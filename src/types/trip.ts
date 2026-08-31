export interface Flight {
  id: string;
  legTitle: string; // e.g. "PRIMER VUELO", "SEGUNDO VUELO"
  originIata: string;
  originCity: string;
  originCountry: string;
  originAirportName: string;
  destinationIata: string;
  destinationCity: string;
  destinationCountry: string;
  destinationAirportName: string;
  airline: string;
  flightNumber: string;
  aircraft: string;
  departureTime: string;
  departureDate: string;
  arrivalTime: string;
  arrivalDate: string;
  seat: string;
  gate: string;
  terminal: string;
  boardingGroup: string;
  pnrCode: string;
  passengerName: string;
  status: 'scheduled' | 'boarding' | 'in-flight' | 'landed' | 'delayed';
  duration: string;
  baggageCarousel?: string;
  checkInDesk?: string;
  boardingTime?: string;
  class?: string;
  eticketNumber?: string;
  qrPayload?: string;
  originCoords: [number, number]; // [lat, lng]
  destCoords: [number, number];
}

export interface TrainJourney {
  id: string;
  journeyTitle: string; // e.g. "TREN DE ALTA VELOCIDAD", "TREN A FLORENCIA", "TREN A VENECIA"
  operator: string; // e.g. "Trenitalia Frecciarossa", "Italo Treno", "Renfe AVE", "Eurostar", "SNCF TGV"
  trainNumber: string; // e.g. "FR 9414", "IT 9920", "AVE 3142"
  trainType: string; // e.g. "Frecciarossa 1000", "High-Speed ETR 500", "Alvia"
  originStationCode: string; // e.g. "ROM", "FIR", "VEN", "MAD", "BCN"
  originStationName: string; // e.g. "Roma Termini", "Firenze Santa Maria Novella"
  originCity: string;
  originCountry: string;
  destinationStationCode: string; // e.g. "FIR", "VCE", "MIL", "BCN", "SEV"
  destinationStationName: string; // e.g. "Firenze S.M.N.", "Venezia Santa Lucia"
  destinationCity: string;
  destinationCountry: string;
  departureDate: string; // e.g. "21 SEP 2026"
  departureTime: string; // e.g. "09:35"
  arrivalDate: string; // e.g. "21 SEP 2026"
  arrivalTime: string; // e.g. "11:11"
  duration: string; // e.g. "1h 36m"
  coach: string; // e.g. "Coche 04" / "Carrozza 04"
  seat: string; // e.g. "12A (Ventana)"
  travelClass: string; // e.g. "Business / Silenzio", "Standard", "Premium", "Club Executive"
  platform: string; // e.g. "Binario 8", "Andén 4"
  pnrCode: string; // e.g. "TRN-984210"
  ticketNumber?: string;
  passengerName: string;
  status: 'scheduled' | 'boarding' | 'in-transit' | 'arrived' | 'delayed';
  amenities: string[]; // e.g. ["WiFi Gratis", "Enchufe 220V", "Vagón Bar / Café", "Espacio Equipaje"]
  qrPayload: string;
  originCoords?: [number, number]; // [lat, lng]
  destCoords?: [number, number];
}

export interface Attraction {
  id: string;
  name: string;
  image: string;
  category: 'monument' | 'museum' | 'food' | 'viewpoint' | 'walk';
  visited: boolean;
  notes?: string;
  audioGuideTip?: string;
  locationAddress?: string;
  recommendedDuration?: string;
  ticketRequired?: boolean;
}

export interface Accommodation {
  id: string;
  name: string;
  type: 'hotel' | 'apartment' | 'airbnb' | 'resort' | 'hostel' | 'villa' | 'cruise_cabin';
  destinationCity: string;
  destinationCountry: string;
  countryFlag?: string;
  address: string;
  heroImage: string;
  checkInDate: string; // e.g. "03 SEP 2026"
  checkInTime: string; // e.g. "14:00"
  checkOutDate: string; // e.g. "07 SEP 2026"
  checkOutTime: string; // e.g. "10:30"
  nights: number;
  confirmationCode: string;
  bookingProvider?: string; // e.g. "Booking.com", "Airbnb", "Directo", "Costa Cruceros"
  guestName: string;
  roomType: string;
  guestsCount?: number;
  hasCarParking: boolean;
  hasBreakfast: boolean;
  hasWifi: boolean;
  hasAirConditioning?: boolean;
  hasPool?: boolean;
  hasKitchen?: boolean;
  amenities: string[];
  totalPrice?: string;
  currency?: string;
  isPaid?: boolean;
  contactPhone?: string;
  contactEmail?: string;
  accessCode?: string;
  wifiNetwork?: string;
  wifiPassword?: string;
  mapUrl?: string;
  notes?: string;
  status: 'confirmed' | 'active' | 'completed' | 'cancelled';
  qrPayload?: string;
}

export interface LodgingDetails {
  name: string;
  address: string;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  confirmationCode: string;
  hasCarParking: boolean;
  notes?: string;
}

export interface Destination {
  id: string;
  order?: number;
  cityName: string;
  countryName: string;
  countryCode: string;
  countryFlag: string;
  heroImage: string;
  stayDates: string; // e.g. "20-22 septiembre"
  arrival: {
    dateTime: string; // "20 SEP - 9:40"
    transportType: string; // "CRUCERO", "AVIÓN", "TREN", "AUTO"
    transportDetails?: string;
  };
  departure: {
    dateTime: string; // "22 SEP - 20:00"
    transportType: string; // "AVIÓN - TAP"
    transportDetails?: string;
  };
  lodging: LodgingDetails;
  hasCar: boolean;
  carRentalCompany?: string;
  attractions: Attraction[];
  lat: number;
  lng: number;
  currencyCode: string;
}

export interface DocumentPass {
  id: string;
  title: string;
  type: 'flight' | 'hotel' | 'passport' | 'car' | 'insurance' | 'cruise';
  subtitle: string;
  confirmationNumber: string;
  qrPayload: string;
  passengerName: string;
  validDates: string;
  details: { label: string; value: string }[];
}

export interface ItineraryActivity {
  id: string;
  dayIndex: number;
  dateFormatted: string;
  time: string;
  title: string;
  category: 'flight' | 'stay' | 'attraction' | 'cruise' | 'transport' | 'meal';
  location: string;
  completed: boolean;
  destinationId?: string;
}

export interface CurrencyRate {
  code: string;
  name: string;
  symbol: string;
  rateAgainstEUR: number;
  flag: string;
}
