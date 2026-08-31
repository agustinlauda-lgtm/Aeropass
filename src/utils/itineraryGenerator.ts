import { Flight, Destination, DocumentPass, ItineraryActivity } from '../types/trip';

// Helper to extract day number, month, and time from flexible strings
export function parseDateComponents(
  dateStr: string,
  timeStr?: string
): { day: number; month: number; year: number; hours: number; minutes: number; sortKey: number } {
  const currentYear = 2026;
  const clean = (dateStr || '').toLowerCase();

  let day = 1;
  let month = 8; // Default to September (month index 8)
  let year = currentYear;

  // Month extraction
  const monthsMap: Record<string, number> = {
    enero: 0, ene: 0,
    febrero: 1, feb: 1,
    marzo: 2, mar: 2,
    abril: 3, abr: 3,
    mayo: 4, may: 4,
    junio: 5, jun: 5,
    julio: 6, jul: 6,
    agosto: 7, ago: 7,
    septiembre: 8, sep: 8, setiembre: 8,
    octubre: 9, oct: 9,
    noviembre: 10, nov: 10,
    diciembre: 11, dic: 11,
  };

  for (const [k, v] of Object.entries(monthsMap)) {
    if (clean.includes(k)) {
      month = v;
      break;
    }
  }

  // Year extraction
  const yearMatch = clean.match(/\b(202[4-9]|203[0-9])\b/);
  if (yearMatch) {
    year = parseInt(yearMatch[1], 10);
  }

  // Day extraction (1 to 31)
  const dayMatch = clean.match(/\b([1-9]|[12][0-9]|3[01])\b/);
  if (dayMatch) {
    day = parseInt(dayMatch[1], 10);
  }

  // Time extraction
  let hours = 12;
  let minutes = 0;
  const timeSource = timeStr || dateStr || '';
  const timeMatch = timeSource.match(/(\d{1,2}):(\d{2})/);
  if (timeMatch) {
    hours = parseInt(timeMatch[1], 10);
    minutes = parseInt(timeMatch[2], 10);
  }

  const dateObj = new Date(year, month, day, hours, minutes, 0);
  const sortKey = dateObj.getTime();

  return { day, month, year, hours, minutes, sortKey };
}

// Calculate day index relative to trip start (Sep 2 = Day 1)
export function calculateTripDayIndex(day: number, month: number, tripStartDay = 2, tripStartMonth = 8): number {
  if (month === tripStartMonth) {
    return Math.max(1, day - tripStartDay + 1);
  } else if (month > tripStartMonth) {
    // For October (30 days in Sep)
    return Math.max(1, (30 - tripStartDay + 1) + day);
  }
  return 1;
}

// Format friendly date in Spanish
export function formatFriendlyDate(day: number, month: number): string {
  const monthNames = [
    'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
    'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
  ];
  const daysOfWeek = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const dateObj = new Date(2026, month, day);
  const dayName = daysOfWeek[dateObj.getDay()];
  return `${dayName} ${day} ${monthNames[month] || 'Sep'}`;
}

/**
 * Automatically generates a unified chronological itinerary from all raw data:
 * - Flights (100% synchronized from current flights)
 * - Destinations (arrival, check-in, attractions, check-out, departure)
 * - Documents (cruises, passes)
 * - Custom user activities (excluding legacy/duplicate flight stubs)
 */
export function generateAutoItinerary(
  flights: Flight[],
  destinations: Destination[],
  documents: DocumentPass[] = [],
  customActivities: ItineraryActivity[] = [],
  completedMap: Record<string, boolean> = {}
): ItineraryActivity[] {
  const generated: Array<{ item: ItineraryActivity; sortKey: number }> = [];

  // Build a completed lookup map if not passed or partial
  const statusMap: Record<string, boolean> = { ...completedMap };
  customActivities.forEach((act) => {
    if (act.completed !== undefined) {
      statusMap[act.id] = act.completed;
    }
  });

  // 1. FLIGHTS (Direct from user's flights in Datos)
  flights.forEach((flight, idx) => {
    const { day, month, sortKey } = parseDateComponents(flight.departureDate, flight.departureTime);
    const dayIndex = calculateTripDayIndex(day, month);
    const id = `itin-flight-${flight.id || idx}`;

    const legPrefix = flight.legTitle ? `${flight.legTitle}: ` : '';
    const title = `${legPrefix}Vuelo ${flight.airline} ${flight.flightNumber} (${flight.originIata} ➔ ${flight.destinationIata})`;
    
    let location = `${flight.originCity} (${flight.originIata}) ➔ ${flight.destinationCity} (${flight.destinationIata})`;
    if (flight.terminal) location += ` • Terminal ${flight.terminal}`;
    if (flight.gate) location += ` • Puerta ${flight.gate}`;
    if (flight.pnrCode) location += ` • PNR: ${flight.pnrCode}`;

    generated.push({
      sortKey,
      item: {
        id,
        dayIndex,
        dateFormatted: formatFriendlyDate(day, month),
        time: flight.departureTime || '12:00',
        title,
        category: 'flight',
        location,
        completed: statusMap[id] ?? (flight.status === 'landed'),
      },
    });
  });

  // 2. DESTINATIONS
  destinations.forEach((dest) => {
    // Arrival
    if (dest.arrival && dest.arrival.dateTime) {
      const { day, month, sortKey } = parseDateComponents(dest.arrival.dateTime);
      const dayIndex = calculateTripDayIndex(day, month);
      const id = `itin-dest-arr-${dest.id}`;
      const isCruise = dest.arrival.transportType.toLowerCase().includes('cruc');

      generated.push({
        sortKey,
        item: {
          id,
          dayIndex,
          dateFormatted: formatFriendlyDate(day, month),
          time: dest.arrival.dateTime.includes('-') ? dest.arrival.dateTime.split('-')[1].trim() : '09:00',
          title: `Llegada a ${dest.cityName} (${dest.arrival.transportType})`,
          category: isCruise ? 'cruise' : 'transport',
          location: dest.arrival.transportDetails || `${dest.cityName}, ${dest.countryName}`,
          completed: statusMap[id] ?? false,
          destinationId: dest.id,
        },
      });
    }

    // Lodging Check-In
    if (dest.lodging && dest.lodging.checkInDate) {
      const { day, month, sortKey } = parseDateComponents(dest.lodging.checkInDate, dest.lodging.checkInTime);
      const dayIndex = calculateTripDayIndex(day, month);
      const id = `itin-dest-checkin-${dest.id}`;

      generated.push({
        sortKey,
        item: {
          id,
          dayIndex,
          dateFormatted: formatFriendlyDate(day, month),
          time: dest.lodging.checkInTime || '14:00',
          title: `Check-in en ${dest.lodging.name}`,
          category: 'stay',
          location: dest.lodging.address || `${dest.cityName}`,
          completed: statusMap[id] ?? false,
          destinationId: dest.id,
        },
      });
    }

    // Attractions
    if (dest.attractions && dest.attractions.length > 0) {
      const { day: baseDay, month: baseMonth } = parseDateComponents(dest.lodging?.checkInDate || dest.stayDates || '3 SEP');

      dest.attractions.forEach((attr, aIdx) => {
        const attrDay = baseDay + Math.floor(aIdx / 2);
        const dayIndex = calculateTripDayIndex(attrDay, baseMonth);
        const hour = 10 + (aIdx % 2) * 4;
        const timeStr = `${hour}:00`;
        const { sortKey } = parseDateComponents(`${attrDay} SEP`, timeStr);
        const id = `itin-attr-${dest.id}-${attr.id || aIdx}`;

        generated.push({
          sortKey,
          item: {
            id,
            dayIndex,
            dateFormatted: formatFriendlyDate(attrDay, baseMonth),
            time: timeStr,
            title: `Visita ${attr.name}`,
            category: 'attraction',
            location: attr.locationAddress || `${attr.name}, ${dest.cityName}`,
            completed: statusMap[id] ?? attr.visited,
            destinationId: dest.id,
          },
        });
      });
    }

    // Lodging Check-Out
    if (dest.lodging && dest.lodging.checkOutDate) {
      const { day, month, sortKey } = parseDateComponents(dest.lodging.checkOutDate, dest.lodging.checkOutTime);
      const dayIndex = calculateTripDayIndex(day, month);
      const id = `itin-dest-checkout-${dest.id}`;

      generated.push({
        sortKey,
        item: {
          id,
          dayIndex,
          dateFormatted: formatFriendlyDate(day, month),
          time: dest.lodging.checkOutTime || '10:00',
          title: `Check-out en ${dest.lodging.name}`,
          category: 'stay',
          location: dest.lodging.address || `${dest.cityName}`,
          completed: statusMap[id] ?? false,
          destinationId: dest.id,
        },
      });
    }

    // Departure
    if (dest.departure && dest.departure.dateTime) {
      const { day, month, sortKey } = parseDateComponents(dest.departure.dateTime);
      const dayIndex = calculateTripDayIndex(day, month);
      const id = `itin-dest-dep-${dest.id}`;
      const isCruise = dest.departure.transportType.toLowerCase().includes('cruc');

      generated.push({
        sortKey,
        item: {
          id,
          dayIndex,
          dateFormatted: formatFriendlyDate(day, month),
          time: dest.departure.dateTime.includes('-') ? dest.departure.dateTime.split('-')[1].trim() : '18:00',
          title: `Salida de ${dest.cityName} (${dest.departure.transportType})`,
          category: isCruise ? 'cruise' : 'transport',
          location: dest.departure.transportDetails || `${dest.cityName}`,
          completed: statusMap[id] ?? false,
          destinationId: dest.id,
        },
      });
    }
  });

  // 3. DOCUMENTS (Cruises & Special Passes)
  documents.forEach((doc) => {
    if (doc.type === 'cruise') {
      const { day, month, sortKey } = parseDateComponents(doc.validDates || '07 SEP 2026', '11:30');
      const dayIndex = calculateTripDayIndex(day, month);
      const id = `itin-doc-${doc.id}`;

      // Avoid duplicates if already listed under destination
      const alreadyExists = generated.some((g) => g.item.title.toLowerCase().includes('crucero') && g.item.dayIndex === dayIndex);
      if (!alreadyExists) {
        generated.push({
          sortKey,
          item: {
            id,
            dayIndex,
            dateFormatted: formatFriendlyDate(day, month),
            time: '11:30',
            title: `Embarque ${doc.title}`,
            category: 'cruise',
            location: doc.subtitle || 'Terminal de Cruceros',
            completed: statusMap[id] ?? false,
          },
        });
      }
    }
  });

  // 4. USER-CREATED CUSTOM ACTIVITIES ONLY
  // (Filter out any legacy static mock stubs or items of category 'flight' to guarantee 100% alignment with flights in Datos)
  customActivities.forEach((act) => {
    const isLegacyMockId = /^itin-(flight|dest|attr|doc|fl|\d+)/.test(act.id);
    const isFlightCategory = act.category === 'flight';

    if (!isLegacyMockId && !isFlightCategory) {
      const { sortKey } = parseDateComponents(act.dateFormatted, act.time);
      generated.push({
        sortKey: sortKey || Date.now(),
        item: {
          ...act,
          completed: statusMap[act.id] ?? act.completed,
        },
      });
    }
  });

  // Sort strictly chronologically by timestamp
  generated.sort((a, b) => a.sortKey - b.sortKey);

  return generated.map((g) => g.item);
}
