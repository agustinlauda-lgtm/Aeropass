import { Destination } from '../types/trip';

/**
 * Spanish and English month mapping to 0-indexed month number
 */
const MONTHS_MAP: Record<string, number> = {
  septiembre: 8, setiembre: 8, september: 8, sept: 8, sep: 8, set: 8,
  octubre: 9, october: 9, oct: 9,
  noviembre: 10, november: 10, nov: 10,
  diciembre: 11, december: 11, dic: 11, dec: 11,
  enero: 0, january: 0, ene: 0, jan: 0,
  febrero: 1, february: 1, feb: 1,
  marzo: 2, march: 2, mar: 2,
  abril: 3, april: 3, abr: 3, apr: 3,
  mayo: 4, may: 4,
  junio: 5, june: 5, jun: 5,
  julio: 6, july: 6, jul: 6,
  agosto: 7, august: 7, ago: 7, aug: 7,
};

/**
 * Parses any flexible date string into components: year, month (0-indexed), day, hours, minutes
 */
function parseFlexibleDateString(
  rawStr: string,
  preferEndOfRange = false,
  defaultDay = 1,
  defaultHour = 9,
  defaultMinute = 0
): Date {
  if (!rawStr || !rawStr.trim()) {
    return new Date(2026, 8, defaultDay, defaultHour, defaultMinute, 0, 0);
  }

  const str = rawStr.trim();
  const lower = str.toLowerCase();

  let year = 2026;
  let month = 8;
  let day = defaultDay;
  let hours = defaultHour;
  let minutes = defaultMinute;

  // 1. Extract hours and minutes if available (e.g. "07:10", "7:10", "21:00")
  const timeMatch = str.match(/(\d{1,2}):(\d{2})/);
  if (timeMatch) {
    hours = parseInt(timeMatch[1], 10);
    minutes = parseInt(timeMatch[2], 10);
  }

  // 2. Check for ISO format: YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = str.match(/\b(202[4-9]|203[0-9])[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (isoMatch) {
    year = parseInt(isoMatch[1], 10);
    month = parseInt(isoMatch[2], 10) - 1;
    day = parseInt(isoMatch[3], 10);
    return new Date(year, month, day, hours, minutes, 0, 0);
  }

  // 3. Check for DD/MM/YYYY or DD-MM-YYYY
  const ddmmyyyyMatch = str.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](202[4-9]|203[0-9])\b/);
  if (ddmmyyyyMatch) {
    day = parseInt(ddmmyyyyMatch[1], 10);
    month = parseInt(ddmmyyyyMatch[2], 10) - 1;
    year = parseInt(ddmmyyyyMatch[3], 10);
    return new Date(year, month, day, hours, minutes, 0, 0);
  }

  // 4. Extract year if present anywhere
  const yearMatch = str.match(/\b(202[4-9]|203[0-9])\b/);
  if (yearMatch) {
    year = parseInt(yearMatch[1], 10);
  }

  // 5. Extract month from name
  for (const [key, val] of Object.entries(MONTHS_MAP)) {
    if (lower.includes(key)) {
      month = val;
      break;
    }
  }

  // 6. Check for date range (e.g. "3-7", "3 al 7", "20-22", "7 - 20")
  const rangeMatch = str.match(/([0-3]?[0-9])\s*(?:-|al|a)\s*([0-3]?[0-9])/i);
  if (rangeMatch) {
    const startRange = parseInt(rangeMatch[1], 10);
    const endRange = parseInt(rangeMatch[2], 10);
    day = preferEndOfRange ? endRange : startRange;
    return new Date(year, month, day, hours, minutes, 0, 0);
  }

  // 7. Single day number extraction (ignoring the 4-digit year)
  const strWithoutYear = str.replace(/\b20\d{2}\b/g, '');
  const dayMatch = strWithoutYear.match(/(?:^|\s|[^\d])([0-3]?[0-9])(?:\s|[^\d]|$)/);
  if (dayMatch) {
    const parsedDay = parseInt(dayMatch[1], 10);
    if (parsedDay >= 1 && parsedDay <= 31) {
      day = parsedDay;
    }
  }

  return new Date(year, month, day, hours, minutes, 0, 0);
}

/**
 * Resilient date parser for destination start date
 */
export function parseDestinationStartDate(dest: Destination): Date {
  if (!dest) return new Date(2026, 8, 3, 7, 10, 0, 0);

  // 1. Try arrival dateTime (e.g. "03 SEP - 7:10", "2026-09-03 07:10", "07 SEP - 11:30")
  if (dest.arrival?.dateTime && dest.arrival.dateTime.trim()) {
    return parseFlexibleDateString(dest.arrival.dateTime, false, 3, 7, 10);
  }

  // 2. Try stayDates (e.g. "3-7 septiembre", "7-20 septiembre", "20-22 septiembre")
  if (dest.stayDates && dest.stayDates.trim()) {
    return parseFlexibleDateString(dest.stayDates, false, 3, 9, 0);
  }

  // 3. Try lodging checkInDate
  if (dest.lodging?.checkInDate && dest.lodging.checkInDate.trim()) {
    return parseFlexibleDateString(dest.lodging.checkInDate, false, 3, 14, 0);
  }

  // 4. Fallback based on known city or order
  const cityUpper = (dest.cityName || '').toUpperCase();
  if (cityUpper.includes('LISBOA') || dest.id === 'dest-lisboa') {
    return new Date(2026, 8, 3, 7, 10, 0, 0);
  }
  if (cityUpper.includes('CRUCERO') || dest.id === 'dest-crucero') {
    return new Date(2026, 8, 7, 11, 30, 0, 0);
  }
  if (cityUpper.includes('ROMA') || dest.id === 'dest-roma') {
    return new Date(2026, 8, 20, 9, 40, 0, 0);
  }

  const order = Math.max(1, dest.order || 1);
  return new Date(2026, 8, Math.min(28, (order - 1) * 4 + 3), 9, 0, 0, 0);
}

/**
 * Resilient date parser for destination end date
 */
export function parseDestinationEndDate(dest: Destination): Date {
  if (!dest) return new Date(2026, 8, 7, 11, 30, 0, 0);

  // 1. Try departure dateTime (e.g. "07 SEP - 11:30", "22 SEP - 20:00")
  if (dest.departure?.dateTime && dest.departure.dateTime.trim()) {
    return parseFlexibleDateString(dest.departure.dateTime, true, 7, 11, 30);
  }

  // 2. Try stayDates (e.g. "3-7 septiembre" -> 7)
  if (dest.stayDates && dest.stayDates.trim()) {
    return parseFlexibleDateString(dest.stayDates, true, 7, 18, 0);
  }

  // 3. Try lodging checkOutDate
  if (dest.lodging?.checkOutDate && dest.lodging.checkOutDate.trim()) {
    return parseFlexibleDateString(dest.lodging.checkOutDate, true, 7, 10, 0);
  }

  // 4. Fallback based on known city or order
  const cityUpper = (dest.cityName || '').toUpperCase();
  if (cityUpper.includes('LISBOA') || dest.id === 'dest-lisboa') {
    return new Date(2026, 8, 7, 11, 30, 0, 0);
  }
  if (cityUpper.includes('CRUCERO') || dest.id === 'dest-crucero') {
    return new Date(2026, 8, 20, 9, 40, 0, 0);
  }
  if (cityUpper.includes('ROMA') || dest.id === 'dest-roma') {
    return new Date(2026, 8, 22, 20, 0, 0, 0);
  }

  const order = Math.max(1, dest.order || 1);
  return new Date(2026, 8, Math.min(30, (order - 1) * 4 + 7), 18, 0, 0, 0);
}

/**
 * Returns the closest / next upcoming destination by dates.
 * Priority:
 * 1. Currently active destination (if now is between startDate and endDate).
 * 2. Next future destination with the smallest non-negative time difference.
 * 3. Fallback: First destination by chronological order (Lisboa).
 */
export function getNextUpcomingDestination(
  destinations: Destination[],
  now: Date = new Date()
): Destination | null {
  if (!destinations || destinations.length === 0) return null;

  const nowMs = now.getTime();

  // Sort destinations chronologically by their calculated start date
  const sorted = [...destinations].sort((a, b) => {
    const startA = parseDestinationStartDate(a).getTime();
    const startB = parseDestinationStartDate(b).getTime();
    if (startA !== startB) return startA - startB;
    return (a.order || 0) - (b.order || 0);
  });

  // 1. Check for currently active destination
  const activeNow = sorted.find((d) => {
    const start = parseDestinationStartDate(d).getTime();
    const end = parseDestinationEndDate(d).getTime();
    return nowMs >= start && nowMs <= end;
  });
  if (activeNow) return activeNow;

  // 2. Find the closest upcoming future destination
  const upcoming = sorted.find((d) => {
    const start = parseDestinationStartDate(d).getTime();
    return start > nowMs;
  });
  if (upcoming) return upcoming;

  // 3. Fallback to the first sorted destination (e.g. Lisboa)
  return sorted[0];
}

/**
 * Calculates human-readable timing status for a destination
 */
export function getDestinationTimingInfo(
  dest: Destination,
  now: Date = new Date()
): {
  isCurrent: boolean;
  isUpcoming: boolean;
  isPast: boolean;
  daysRemaining: number;
  badgeLabel: string;
} {
  const start = parseDestinationStartDate(dest);
  const end = parseDestinationEndDate(dest);
  const nowMs = now.getTime();
  const startMs = start.getTime();
  const endMs = end.getTime();

  if (nowMs >= startMs && nowMs <= endMs) {
    return {
      isCurrent: true,
      isUpcoming: false,
      isPast: false,
      daysRemaining: 0,
      badgeLabel: 'DESTINO EN CURSO',
    };
  }

  if (startMs > nowMs) {
    const diffDays = Math.ceil((startMs - nowMs) / (1000 * 60 * 60 * 24));
    return {
      isCurrent: false,
      isUpcoming: true,
      isPast: false,
      daysRemaining: diffDays,
      badgeLabel: diffDays === 1 ? 'MAÑANA' : `EN ${diffDays} DÍAS`,
    };
  }

  return {
    isCurrent: false,
    isUpcoming: false,
    isPast: true,
    daysRemaining: 0,
    badgeLabel: 'DESTINO PASADO',
  };
}
