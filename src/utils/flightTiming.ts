import { Flight, TrainJourney } from '../types/trip';

/**
 * Resilient date parser for flight and train strings (e.g. "Miércoles 2 Septiembre", "2026-09-02", "20 SEP", "02/09/2026")
 * and departure times (e.g. "13:30", "13:30 hs").
 */
export function parseDateFromStrings(departureDate: string = '', departureTime: string = ''): Date {
  let year = 2026; // Base trip year
  let month = 8; // Default to September (0-indexed: 8 = Septiembre)
  let day = 2;
  let hours = 12;
  let minutes = 0;

  // 1. Extract hours and minutes from departureTime
  if (departureTime) {
    const timeMatch = departureTime.match(/(\d{1,2}):(\d{2})/);
    if (timeMatch) {
      hours = parseInt(timeMatch[1], 10);
      minutes = parseInt(timeMatch[2], 10);
    }
  }

  const rawDateStr = (departureDate || '').trim().toLowerCase();

  // 2. Check for ISO format (YYYY-MM-DD or YYYY/MM/DD)
  const isoMatch = rawDateStr.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (isoMatch) {
    year = parseInt(isoMatch[1], 10);
    month = parseInt(isoMatch[2], 10) - 1;
    day = parseInt(isoMatch[3], 10);
  } else {
    // 3. Check for DD/MM/YYYY or DD-MM-YYYY
    const ddmmyyyyMatch = rawDateStr.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
    if (ddmmyyyyMatch) {
      day = parseInt(ddmmyyyyMatch[1], 10);
      month = parseInt(ddmmyyyyMatch[2], 10) - 1;
      year = parseInt(ddmmyyyyMatch[3], 10);
    } else {
      // 4. Extract year if present
      const yearMatch = rawDateStr.match(/\b(202[4-9]|203[0-9])\b/);
      if (yearMatch) {
        year = parseInt(yearMatch[1], 10);
      }

      // Spanish and English month mapping
      const monthsMap: Record<string, number> = {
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

      for (const [key, val] of Object.entries(monthsMap)) {
        if (rawDateStr.includes(key)) {
          month = val;
          break;
        }
      }

      // Extract day number (clean 4-digit year first to avoid matching "20" from "2026")
      const strWithoutYear = rawDateStr.replace(/\b20\d{2}\b/g, '');
      const dayMatch = strWithoutYear.match(/(?:^|\s|[^\d])([0-3]?[0-9])(?:\s|[^\d]|$)/);
      if (dayMatch) {
        const parsedDay = parseInt(dayMatch[1], 10);
        if (parsedDay >= 1 && parsedDay <= 31) {
          day = parsedDay;
        }
      }
    }
  }

  return new Date(year, month, day, hours, minutes, 0, 0);
}

/**
 * Resilient date parser for flight objects.
 */
export function parseFlightDate(flight: Flight): Date {
  if (!flight) return new Date();
  return parseDateFromStrings(flight.departureDate, flight.departureTime);
}

/**
 * Resilient date parser for train journey objects.
 */
export function parseTrainDate(train: TrainJourney): Date {
  if (!train) return new Date();
  return parseDateFromStrings(train.departureDate, train.departureTime);
}

/**
 * Checks if a flight is in the past (countdown <= 0 or landed).
 */
export function isFlightPast(flight: Flight, now: Date = new Date()): boolean {
  if (!flight) return false;
  if (flight.status === 'landed') return true;

  const departureDateObj = parseFlightDate(flight);
  return departureDateObj.getTime() <= now.getTime();
}

/**
 * Checks if a train journey is in the past (countdown <= 0 or arrived).
 */
export function isTrainPast(train: TrainJourney, now: Date = new Date()): boolean {
  if (!train) return false;
  if (train.status === 'arrived') return true;

  const departureDateObj = parseTrainDate(train);
  return departureDateObj.getTime() <= now.getTime();
}

/**
 * Finds the first flight that is upcoming (has NOT departed yet).
 * If all have departed, returns the last flight or null if empty.
 */
export function getNextUpcomingFlight(flights: Flight[], now: Date = new Date()): Flight | null {
  if (!flights || flights.length === 0) return null;

  // Search for the first flight that hasn't departed yet
  const nextFlight = flights.find((f) => !isFlightPast(f, now));
  if (nextFlight) return nextFlight;

  // If all flights have departed, fallback to the last flight (or first)
  return flights[flights.length - 1] || flights[0];
}

/**
 * Returns the ID of the next upcoming flight.
 */
export function getNextUpcomingFlightId(flights: Flight[], now: Date = new Date()): string {
  const nextFlight = getNextUpcomingFlight(flights, now);
  return nextFlight ? nextFlight.id : (flights[0]?.id || '');
}

/**
 * Finds the first train that is upcoming (has NOT departed yet).
 * If all have departed, returns the last train or null if empty.
 */
export function getNextUpcomingTrain(trains: TrainJourney[], now: Date = new Date()): TrainJourney | null {
  if (!trains || trains.length === 0) return null;

  const nextTrain = trains.find((t) => !isTrainPast(t, now));
  if (nextTrain) return nextTrain;

  return trains[trains.length - 1] || trains[0];
}

/**
 * Returns the ID of the next upcoming train.
 */
export function getNextUpcomingTrainId(trains: TrainJourney[], now: Date = new Date()): string {
  const nextTrain = getNextUpcomingTrain(trains, now);
  return nextTrain ? nextTrain.id : (trains[0]?.id || '');
}

export interface CountdownMetrics {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
  isPast: boolean;
  formattedText: string;
}

/**
 * Calculates countdown metrics from a target Date object.
 */
export function calculateCountdownFromDate(targetDate: Date, isCompleted: boolean = false, completedText: string = 'Finalizado', now: Date = new Date()): CountdownMetrics {
  const diffMs = targetDate.getTime() - now.getTime();
  const isPast = diffMs <= 0 || isCompleted;

  if (isPast) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSeconds: 0,
      isPast: true,
      formattedText: completedText,
    };
  }

  const totalSec = Math.floor(diffMs / 1000);
  const d = Math.floor(totalSec / (3600 * 24));
  const h = Math.floor((totalSec % (3600 * 24)) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  let formattedText = '';
  if (d > 0) {
    formattedText = `${d}d ${h}h ${m}m`;
  } else if (h > 0) {
    formattedText = `${h}h ${m}m ${s}s`;
  } else {
    formattedText = `${m}m ${s}s`;
  }

  return {
    days: d,
    hours: h,
    minutes: m,
    seconds: s,
    totalSeconds: totalSec,
    isPast: false,
    formattedText,
  };
}

/**
 * Calculates countdown metrics for a flight.
 */
export function getFlightCountdown(flight: Flight, now: Date = new Date()): CountdownMetrics {
  if (!flight) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSeconds: 0,
      isPast: true,
      formattedText: 'Sin datos',
    };
  }

  const departureDateObj = parseFlightDate(flight);
  const isLanded = flight.status === 'landed';
  return calculateCountdownFromDate(departureDateObj, isLanded, isLanded ? 'Aterrizado' : 'Despegado', now);
}

/**
 * Calculates countdown metrics for a train journey.
 */
export function getTrainCountdown(train: TrainJourney, now: Date = new Date()): CountdownMetrics {
  if (!train) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSeconds: 0,
      isPast: true,
      formattedText: 'Sin datos',
    };
  }

  const departureDateObj = parseTrainDate(train);
  const isArrived = train.status === 'arrived';
  return calculateCountdownFromDate(departureDateObj, isArrived, isArrived ? 'Arribado' : 'Partida realizada', now);
}
