import React, { useState, useEffect, useRef } from 'react';
import { X, Plane, Train, MapPin, Calendar, FileText, Sparkles, Image, Check, Camera, Armchair, Search, Loader2, Globe, RefreshCw } from 'lucide-react';
import { Flight, TrainJourney, Destination, Attraction, ItineraryActivity, DocumentPass } from '../types/trip';
import { PhotoPickerModal } from './PhotoPickerModal';
import { CountryFlagBadge } from './CountryFlagBadge';
import { resolveCountryCode, resolveCountryEmoji, resolveCountryFlagList } from '../utils/countryFlags';
import { fetchFirstAttractionPhoto } from '../services/attractionPhotoService';

export type ModalType = 'flight' | 'train' | 'destination' | 'attraction' | 'activity' | 'document';

interface ManualEntryModalProps {
  isOpen: boolean;
  modalType: ModalType;
  selectedDestIdForAttr?: string;
  destinations: Destination[];
  onClose: () => void;
  onSaveFlight: (flight: Flight) => void;
  onSaveTrain?: (train: TrainJourney) => void;
  onSaveDestination: (destination: Destination) => void;
  onSaveAttraction: (destId: string, attraction: Attraction) => void;
  onSaveActivity: (activity: ItineraryActivity) => void;
  onSaveDocument: (doc: DocumentPass) => void;
}

export const ManualEntryModal: React.FC<ManualEntryModalProps> = ({
  isOpen,
  modalType,
  selectedDestIdForAttr,
  destinations,
  onClose,
  onSaveFlight,
  onSaveTrain,
  onSaveDestination,
  onSaveAttraction,
  onSaveActivity,
  onSaveDocument,
}) => {
  if (!isOpen) return null;

  // Flight State
  const [flightForm, setFlightForm] = useState({
    legTitle: 'NUEVO VUELO',
    originIata: 'EZE',
    originCity: 'Buenos Aires',
    originCountry: 'Argentina',
    destinationIata: 'MAD',
    destinationCity: 'Madrid',
    destinationCountry: 'España',
    airline: 'IBERIA',
    flightNumber: 'IB6844',
    aircraft: 'A350-900',
    departureTime: '21:30',
    departureDate: 'Viernes 25 Septiembre',
    arrivalTime: '14:20',
    arrivalDate: 'Sábado 26 Septiembre',
    seat: '12J',
    gate: '18',
    terminal: 'T4',
    boardingGroup: 'GRUPO 1',
    pnrCode: 'IBZ991 – KKL002',
    passengerName: 'AGUSTIN LAUDA',
    duration: '11h 50m',
  });

  // Train State
  const [trainForm, setTrainForm] = useState({
    journeyTitle: 'TREN DE ALTA VELOCIDAD',
    operator: 'Trenitalia Frecciarossa',
    trainNumber: 'FR 9420',
    trainType: 'Frecciarossa 1000',
    originStationCode: 'ROM',
    originStationName: 'Roma Termini',
    originCity: 'Roma',
    originCountry: 'Italia',
    destinationStationCode: 'FIR',
    destinationStationName: 'Firenze Santa Maria Novella',
    destinationCity: 'Florencia',
    destinationCountry: 'Italia',
    departureDate: 'Lunes 21 Septiembre',
    departureTime: '10:30',
    arrivalDate: 'Lunes 21 Septiembre',
    arrivalTime: '12:06',
    duration: '1h 36m',
    coach: 'Coche 03',
    seat: '09A (Ventana)',
    travelClass: 'Business / Silenzio',
    platform: 'Binario 7',
    pnrCode: 'TRN-773190',
    passengerName: 'AGUSTIN LAUDA',
  });

  // Destination State
  const [destForm, setDestForm] = useState({
    order: destinations.length + 1,
    cityName: 'BARCELONA',
    countryName: 'ESPAÑA',
    countryCode: 'ES',
    countryFlag: '🇪🇸',
    heroImage: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?q=80&w=1200&auto=format&fit=crop',
    stayDates: '26-30 septiembre',
    arrivalDateTime: '26 SEP - 18:00',
    arrivalTransport: 'TREN - AVE',
    departureDateTime: '30 SEP - 10:00',
    departureTransport: 'AVIÓN - VUELING',
    lodgingName: 'HOTEL ARTS BARCELONA',
    lodgingAddress: 'Marina 19-21, 08005 Barcelona',
    hasCar: false,
  });

  const [isPhotoPickerOpen, setIsPhotoPickerOpen] = useState(false);
  const [isAttrPhotoPickerOpen, setIsAttrPhotoPickerOpen] = useState(false);
  const [isFetchingAttrPhoto, setIsFetchingAttrPhoto] = useState(false);
  const [attrPhotoStatus, setAttrPhotoStatus] = useState<string | null>(null);

  // Attraction State
  const [targetDestId, setTargetDestId] = useState<string>(selectedDestIdForAttr || destinations[0]?.id || '');
  const [attrForm, setAttrForm] = useState({
    name: 'SAGRADA FAMILIA',
    image: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?q=80&w=800&auto=format&fit=crop',
    category: 'monument' as Attraction['category'],
    recommendedDuration: '2 horas',
    locationAddress: 'C/ de Mallorca, 401, 08013 Barcelona',
    notes: 'Entrada reservada para las torres del Nacimiento a las 11:30.',
    audioGuideTip: 'Descargar la app oficial con los audios en español.',
  });

  const lastSearchedName = useRef<string>('');

  // Auto fetch attraction photo when name or destination changes
  useEffect(() => {
    if (modalType !== 'attraction') return;
    const name = attrForm.name?.trim();
    if (!name || name.length < 2 || name === lastSearchedName.current) return;

    const timer = setTimeout(async () => {
      const destCity = destinations.find((d) => d.id === targetDestId)?.cityName;
      lastSearchedName.current = name;
      setIsFetchingAttrPhoto(true);
      setAttrPhotoStatus('Buscando foto en Google...');
      try {
        const photoUrl = await fetchFirstAttractionPhoto(name, destCity);
        if (photoUrl) {
          setAttrForm((prev) => ({ ...prev, image: photoUrl }));
          setAttrPhotoStatus('⭐ Primera foto de Google cargada');
        } else {
          setAttrPhotoStatus(null);
        }
      } catch (e) {
        console.error('Error auto-fetching photo:', e);
        setAttrPhotoStatus(null);
      } finally {
        setIsFetchingAttrPhoto(false);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [attrForm.name, targetDestId, modalType, destinations]);

  const handleManualSearchAttrPhoto = async () => {
    const name = attrForm.name?.trim();
    if (!name) return;
    const destCity = destinations.find((d) => d.id === targetDestId)?.cityName;
    setIsFetchingAttrPhoto(true);
    setAttrPhotoStatus('Buscando foto en Google...');
    try {
      const photoUrl = await fetchFirstAttractionPhoto(name, destCity);
      if (photoUrl) {
        setAttrForm((prev) => ({ ...prev, image: photoUrl }));
        setAttrPhotoStatus('⭐ Primera foto de Google cargada');
      }
    } catch (e) {
      console.error('Error searching photo:', e);
    } finally {
      setIsFetchingAttrPhoto(false);
    }
  };

  // Activity State
  const [actForm, setActForm] = useState({
    dayIndex: 1,
    dateFormatted: 'Jueves 24 Sep',
    time: '19:00',
    title: 'Cena de bienvenida & tapas en El Born',
    category: 'meal' as ItineraryActivity['category'],
    location: 'Bar del Pla, Barcelona',
  });

  // Document State
  const [docForm, setDocForm] = useState({
    title: 'Reserva Hotel Barcelona',
    subtitle: 'Hotel Arts Barcelona 5*',
    type: 'hotel' as DocumentPass['type'],
    confirmationNumber: 'BK-BARC-8812',
    passengerName: 'AGUSTIN LAUDA',
    validDates: '26 - 30 SEP 2026',
    qrPayload: 'HOTEL:ARTS:BARC:8812:GUEST:AGUSTIN-LAUDA',
  });

  const handleFlightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newFlight: Flight = {
      id: `flight-${Date.now()}`,
      legTitle: flightForm.legTitle || '',
      airline: flightForm.airline || '',
      flightNumber: (flightForm.flightNumber || '').toUpperCase(),
      aircraft: flightForm.aircraft || '',
      originIata: (flightForm.originIata || '').toUpperCase(),
      originCity: flightForm.originCity || '',
      originCountry: flightForm.originCountry || '',
      originAirportName: flightForm.originCity ? `${flightForm.originCity} Airport` : '',
      destinationIata: (flightForm.destinationIata || '').toUpperCase(),
      destinationCity: flightForm.destinationCity || '',
      destinationCountry: flightForm.destinationCountry || '',
      destinationAirportName: flightForm.destinationCity ? `${flightForm.destinationCity} Airport` : '',
      departureDate: flightForm.departureDate || '',
      departureTime: flightForm.departureTime || '',
      arrivalDate: flightForm.arrivalDate || '',
      arrivalTime: flightForm.arrivalTime || '',
      seat: flightForm.seat || '',
      gate: flightForm.gate || '',
      terminal: flightForm.terminal || '',
      boardingGroup: flightForm.boardingGroup || '',
      pnrCode: (flightForm.pnrCode || '').toUpperCase(),
      passengerName: (flightForm.passengerName || '').toUpperCase(),
      duration: flightForm.duration || '',
      status: 'scheduled',
      originCoords: [-34.82, -58.53],
      destCoords: [40.48, -3.56],
    };
    onSaveFlight(newFlight);
    onClose();
  };

  const handleTrainSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTrain: TrainJourney = {
      id: `train-${Date.now()}`,
      journeyTitle: trainForm.journeyTitle || '',
      operator: trainForm.operator || '',
      trainNumber: (trainForm.trainNumber || '').toUpperCase(),
      trainType: trainForm.trainType || '',
      originStationCode: (trainForm.originStationCode || '').toUpperCase(),
      originStationName: trainForm.originStationName || '',
      originCity: trainForm.originCity || '',
      originCountry: trainForm.originCountry || '',
      destinationStationCode: (trainForm.destinationStationCode || '').toUpperCase(),
      destinationStationName: trainForm.destinationStationName || '',
      destinationCity: trainForm.destinationCity || '',
      destinationCountry: trainForm.destinationCountry || '',
      departureDate: trainForm.departureDate || '',
      departureTime: trainForm.departureTime || '',
      arrivalDate: trainForm.arrivalDate || '',
      arrivalTime: trainForm.arrivalTime || '',
      duration: trainForm.duration || '',
      coach: trainForm.coach || '',
      seat: trainForm.seat || '',
      travelClass: trainForm.travelClass || '',
      platform: trainForm.platform || '',
      pnrCode: (trainForm.pnrCode || '').toUpperCase(),
      passengerName: (trainForm.passengerName || '').toUpperCase(),
      status: 'scheduled',
      amenities: ['WiFi Alta Velocidad', 'Enchufe 220V + USB', 'Vagón Bar', 'Espacio Equipaje'],
      qrPayload: `${trainForm.operator || ''}|${trainForm.trainNumber || ''}|${trainForm.originStationCode || ''}-${trainForm.destinationStationCode || ''}|${trainForm.passengerName || ''}|${trainForm.pnrCode || ''}`,
    };
    if (onSaveTrain) {
      onSaveTrain(newTrain);
    }
    onClose();
  };

  const handleDestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCity = destForm.cityName ? destForm.cityName.toLowerCase().replace(/\s+/g, '-') : 'nuevo-destino';
    const newDest: Destination = {
      id: `dest-${cleanCity}-${Date.now()}`,
      order: Number(destForm.order) || (destinations.length + 1),
      cityName: (destForm.cityName || '').toUpperCase(),
      countryName: (destForm.countryName || '').toUpperCase(),
      countryCode: (destForm.countryCode || '').toUpperCase(),
      countryFlag: destForm.countryFlag || '',
      heroImage: destForm.heroImage || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=1200&auto=format&fit=crop',
      stayDates: destForm.stayDates || '',
      arrival: {
        dateTime: destForm.arrivalDateTime || '',
        transportType: (destForm.arrivalTransport || '').toUpperCase(),
      },
      departure: {
        dateTime: destForm.departureDateTime || '',
        transportType: (destForm.departureTransport || '').toUpperCase(),
      },
      lodging: {
        name: (destForm.lodgingName || '').toUpperCase(),
        address: destForm.lodgingAddress || '',
        checkInDate: destForm.arrivalDateTime?.split('-')[0]?.trim() || '',
        checkInTime: '15:00',
        checkOutDate: destForm.departureDateTime?.split('-')[0]?.trim() || '',
        checkOutTime: '11:00',
        confirmationCode: `CONF-${Math.floor(1000 + Math.random() * 9000)}`,
        hasCarParking: destForm.hasCar,
      },
      hasCar: destForm.hasCar,
      lat: 41.3851,
      lng: 2.1734,
      currencyCode: 'EUR',
      attractions: [
        {
          id: `attr-init-${Date.now()}`,
          name: 'LUGAR DESTACADO',
          image: 'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?q=80&w=800&auto=format&fit=crop',
          category: 'monument',
          visited: false,
          recommendedDuration: '2 horas',
          notes: 'Punto de interés turístico.',
          locationAddress: '',
        }
      ],
    };
    onSaveDestination(newDest);
    onClose();
  };

  const handleAttrSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newAttr: Attraction = {
      id: `attr-${Date.now()}`,
      name: (attrForm.name || '').toUpperCase(),
      image: attrForm.image || 'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?q=80&w=800&auto=format&fit=crop',
      category: attrForm.category || 'monument',
      visited: false,
      recommendedDuration: attrForm.recommendedDuration || '',
      locationAddress: attrForm.locationAddress || '',
      notes: attrForm.notes || '',
      audioGuideTip: attrForm.audioGuideTip || '',
    };
    onSaveAttraction(targetDestId, newAttr);
    onClose();
  };

  const handleActSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newAct: ItineraryActivity = {
      id: `itin-${Date.now()}`,
      dayIndex: Number(actForm.dayIndex) || 1,
      dateFormatted: actForm.dateFormatted || '',
      time: actForm.time || '',
      title: actForm.title || '',
      category: actForm.category || 'attraction',
      location: actForm.location || '',
      completed: false,
    };
    onSaveActivity(newAct);
    onClose();
  };

  const handleDocSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newDoc: DocumentPass = {
      id: `doc-${Date.now()}`,
      title: docForm.title || '',
      subtitle: docForm.subtitle || '',
      type: docForm.type || 'hotel',
      confirmationNumber: (docForm.confirmationNumber || '').toUpperCase(),
      passengerName: (docForm.passengerName || '').toUpperCase(),
      validDates: docForm.validDates || '',
      qrPayload: docForm.qrPayload || docForm.confirmationNumber || '',
      details: [
        { label: 'Referencia', value: docForm.confirmationNumber || '' },
        { label: 'Titular', value: docForm.passengerName || '' },
        { label: 'Fechas', value: docForm.validDates || '' },
      ]
    };
    onSaveDocument(newDoc);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="glass bg-[#0a0a14]/90 border border-white/15 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative my-8 backdrop-blur-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
          <div className="flex items-center gap-2.5">
            {modalType === 'flight' && <Plane className="w-5 h-5 text-blue-400" />}
            {modalType === 'train' && <Train className="w-5 h-5 text-emerald-400" />}
            {modalType === 'destination' && <MapPin className="w-5 h-5 text-amber-400" />}
            {modalType === 'attraction' && <Sparkles className="w-5 h-5 text-purple-400" />}
            {modalType === 'activity' && <Calendar className="w-5 h-5 text-emerald-400" />}
            {modalType === 'document' && <FileText className="w-5 h-5 text-cyan-400" />}

            <h3 className="text-base font-bold text-white uppercase tracking-wider">
              {modalType === 'flight' && 'Agregar Nuevo Vuelo'}
              {modalType === 'train' && 'Agregar Nuevo Billete de Tren'}
              {modalType === 'destination' && 'Agregar Nuevo Destino'}
              {modalType === 'attraction' && 'Agregar Lugar / Atracción'}
              {modalType === 'activity' && 'Agregar Actividad al Itinerario'}
              {modalType === 'document' && 'Agregar Documento / Pase'}
            </h3>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 text-slate-400 hover:text-white transition-all border border-white/10 backdrop-blur-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. FLIGHT FORM */}
        {modalType === 'flight' && (
          <form onSubmit={handleFlightSubmit} className="space-y-4 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Título del Tramo</label>
              <input
                type="text"
                value={flightForm.legTitle || ''}
                onChange={(e) => setFlightForm({ ...flightForm, legTitle: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code focus:outline-none focus:border-blue-400 backdrop-blur-md"
                placeholder="TERCER VUELO"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Origen (IATA)</label>
                <input
                  type="text"
                  maxLength={3}
                  value={flightForm.originIata || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, originIata: e.target.value.toUpperCase() })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold font-mono-code uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="EZE"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Ciudad Origen</label>
                <input
                  type="text"
                  value={flightForm.originCity || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, originCity: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="Buenos Aires"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Destino (IATA)</label>
                <input
                  type="text"
                  maxLength={3}
                  value={flightForm.destinationIata || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, destinationIata: e.target.value.toUpperCase() })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold font-mono-code uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="MAD"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Ciudad Destino</label>
                <input
                  type="text"
                  value={flightForm.destinationCity || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, destinationCity: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="Madrid"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Aerolínea</label>
                <input
                  type="text"
                  value={flightForm.airline || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, airline: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="IBERIA"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Nº Vuelo</label>
                <input
                  type="text"
                  value={flightForm.flightNumber || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, flightNumber: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="IB6844"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Avión</label>
                <input
                  type="text"
                  value={flightForm.aircraft || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, aircraft: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="A350-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Salida (Hora / Fecha)</label>
                <input
                  type="text"
                  value={flightForm.departureTime || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, departureTime: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code mb-1 focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="21:30"
                />
                <input
                  type="text"
                  value={flightForm.departureDate || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, departureDate: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-[11px] focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="Viernes 25 Sep"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Llegada (Hora / Fecha)</label>
                <input
                  type="text"
                  value={flightForm.arrivalTime || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, arrivalTime: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code mb-1 focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="14:20"
                />
                <input
                  type="text"
                  value={flightForm.arrivalDate || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, arrivalDate: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-[11px] focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="Sábado 26 Sep"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Asiento</label>
                <input
                  type="text"
                  value={flightForm.seat || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, seat: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="14A"
                />
              </div>
              <div className="col-span-2">
                <label className="text-slate-400 block mb-1">Código PNR / Reserva</label>
                <input
                  type="text"
                  value={flightForm.pnrCode || ''}
                  onChange={(e) => setFlightForm({ ...flightForm, pnrCode: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="BFUWSD – IWZBRQ"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-all shadow-lg shadow-blue-600/25 border border-blue-400/40 mt-2"
            >
              Guardar Tarjeta de Vuelo
            </button>
          </form>
        )}

        {/* 1.5 TRAIN FORM */}
        {modalType === 'train' && (
          <form onSubmit={handleTrainSubmit} className="space-y-4 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Título del Trayecto en Tren</label>
              <input
                type="text"
                value={trainForm.journeyTitle || ''}
                onChange={(e) => setTrainForm({ ...trainForm, journeyTitle: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                placeholder="TREN DE ALTA VELOCIDAD"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="text-slate-400 block mb-1">Operador Ferroviario</label>
                <input
                  type="text"
                  value={trainForm.operator || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, operator: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="Trenitalia Frecciarossa / Italo / Renfe"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Nº de Tren</label>
                <input
                  type="text"
                  value={trainForm.trainNumber || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, trainNumber: e.target.value.toUpperCase() })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code font-bold uppercase focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="FR 9420"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Estación Origen (Código, Estación, Ciudad)</label>
                <input
                  type="text"
                  maxLength={4}
                  value={trainForm.originStationCode || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, originStationCode: e.target.value.toUpperCase() })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold font-mono-code uppercase focus:outline-none focus:border-emerald-400 backdrop-blur-md mb-2"
                  placeholder="ROM"
                />
                <input
                  type="text"
                  value={trainForm.originStationName || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, originStationName: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-400 backdrop-blur-md mb-2"
                  placeholder="Roma Termini"
                />
                <input
                  type="text"
                  value={trainForm.originCity || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, originCity: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-[11px] focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="Roma, Italia"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Estación Destino (Código, Estación, Ciudad)</label>
                <input
                  type="text"
                  maxLength={4}
                  value={trainForm.destinationStationCode || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, destinationStationCode: e.target.value.toUpperCase() })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold font-mono-code uppercase focus:outline-none focus:border-emerald-400 backdrop-blur-md mb-2"
                  placeholder="FIR"
                />
                <input
                  type="text"
                  value={trainForm.destinationStationName || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, destinationStationName: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-400 backdrop-blur-md mb-2"
                  placeholder="Firenze S.M.N."
                />
                <input
                  type="text"
                  value={trainForm.destinationCity || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, destinationCity: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-[11px] focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="Florencia, Italia"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Salida (Hora / Fecha)</label>
                <input
                  type="text"
                  value={trainForm.departureTime || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, departureTime: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-400 backdrop-blur-md mb-2"
                  placeholder="09:35"
                />
                <input
                  type="text"
                  value={trainForm.departureDate || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, departureDate: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="Lunes 21 Septiembre"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Llegada (Hora & Duración)</label>
                <input
                  type="text"
                  value={trainForm.arrivalTime || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, arrivalTime: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-400 backdrop-blur-md mb-2"
                  placeholder="11:11"
                />
                <input
                  type="text"
                  value={trainForm.duration || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, duration: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="1h 36m"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="text-slate-400 block mb-1">Coche / Vagón</label>
                <input
                  type="text"
                  value={trainForm.coach || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, coach: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-2 text-white font-mono-code focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="Coche 04"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Asiento</label>
                <input
                  type="text"
                  value={trainForm.seat || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, seat: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-2 text-white font-mono-code focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="12A"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Andén / Binario</label>
                <input
                  type="text"
                  value={trainForm.platform || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, platform: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-2 text-white font-mono-code focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="Binario 8"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Clase</label>
                <input
                  type="text"
                  value={trainForm.travelClass || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, travelClass: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-2 text-white font-mono-code focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="Business"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Código PNR / Localizador</label>
                <input
                  type="text"
                  value={trainForm.pnrCode || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, pnrCode: e.target.value.toUpperCase() })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code uppercase focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="TRN-884920"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Nombre Pasajero</label>
                <input
                  type="text"
                  value={trainForm.passengerName || ''}
                  onChange={(e) => setTrainForm({ ...trainForm, passengerName: e.target.value.toUpperCase() })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white uppercase focus:outline-none focus:border-emerald-400 backdrop-blur-md"
                  placeholder="AGUSTIN LAUDA"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-all shadow-lg shadow-emerald-600/25 border border-emerald-400/40 mt-2 flex items-center justify-center gap-1.5"
            >
              <Train className="w-4 h-4" />
              <span>Guardar Billete de Tren</span>
            </button>
          </form>
        )}

        {/* 2. DESTINATION FORM */}
        {modalType === 'destination' && (
          <form onSubmit={handleDestSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="text-slate-400 block mb-1">Nombre de la Ciudad</label>
                <input
                  type="text"
                  value={destForm.cityName || ''}
                  onChange={(e) => setDestForm({ ...destForm, cityName: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="BARCELONA"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Bandera</label>
                <input
                  type="text"
                  value={destForm.countryFlag || ''}
                  onChange={(e) => setDestForm({ ...destForm, countryFlag: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-center text-lg focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="🇪🇸"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-400 block">País</label>
                  <span className="text-[10px] font-mono-code text-blue-400">Auto-detectar bandera</span>
                </div>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={destForm.countryName || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      const flagList = resolveCountryFlagList(val);
                      const detectedEmoji = flagList.map((f) => f.emoji).join(' ');
                      const detectedCode = flagList.map((f) => f.code).join(',');
                      setDestForm({
                        ...destForm,
                        countryName: val,
                        countryCode: detectedCode,
                        countryFlag: detectedEmoji,
                      });
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md pr-12"
                    placeholder="ESPAÑA, ITALIA, CROACIA, MONTENEGRO..."
                  />
                  <div className="absolute right-2.5 flex items-center">
                    <CountryFlagBadge country={destForm.countryName || destForm.countryFlag} size="xs" />
                  </div>
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Fechas de Estadía</label>
                <input
                  type="text"
                  value={destForm.stayDates || ''}
                  onChange={(e) => setDestForm({ ...destForm, stayDates: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="20-22 septiembre"
                />
              </div>
            </div>

            {/* Order / Position in Sequence */}
            <div className="bg-amber-500/10 p-3 rounded-2xl border border-amber-400/20 flex items-center justify-between gap-3">
              <div>
                <label className="text-[10px] font-mono-code font-bold text-amber-300 block uppercase">
                  Orden / Posición en el Viaje
                </label>
                <p className="text-[10px] text-slate-400">
                  Número en el orden del itinerario (1 = primero, 2 = segundo...)
                </p>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs font-mono-code text-amber-400 font-bold">#</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={destForm.order ?? ''}
                  onChange={(e) => setDestForm({ ...destForm, order: parseInt(e.target.value, 10) || 1 })}
                  className="w-16 bg-black/50 border border-amber-400/40 rounded-xl px-2.5 py-1.5 text-white font-mono-code font-bold text-center text-sm focus:outline-none focus:border-amber-300"
                />
              </div>
            </div>

            {/* Photo Selection with Picker & Preview */}
            <div className="bg-white/5 p-3 rounded-2xl border border-white/10 space-y-2 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-mono-code font-bold text-slate-300 block uppercase">
                  Foto Principal (Hero Image)
                </label>
                <button
                  type="button"
                  onClick={() => setIsPhotoPickerOpen(true)}
                  className="px-3 py-1 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] flex items-center gap-1.5 transition-all shadow-md shadow-amber-600/20"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Elegir Foto / Galería</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                {destForm.heroImage && (
                  <img
                    src={destForm.heroImage}
                    alt="Preview"
                    className="w-16 h-16 rounded-xl object-cover border border-white/20 shrink-0 shadow"
                  />
                )}
                <div className="flex-1">
                  <input
                    type="url"
                    value={destForm.heroImage || ''}
                    onChange={(e) => setDestForm({ ...destForm, heroImage: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white text-[11px] focus:outline-none focus:border-amber-400"
                    placeholder="https://images.unsplash.com/..."
                  />
                  <span className="text-[9px] text-slate-400 mt-0.5 block">
                    Haz clic en "Elegir Foto / Galería" para explorar fotos o subir tu propia foto.
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white/5 p-3.5 rounded-2xl border border-white/10 space-y-3 backdrop-blur-md">
              <span className="text-[10px] font-mono-code font-bold text-slate-300 uppercase block">
                Detalles del Viaje
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-0.5">Llegada (Fecha & Hora)</label>
                  <input
                    type="text"
                    value={destForm.arrivalDateTime || ''}
                    onChange={(e) => setDestForm({ ...destForm, arrivalDateTime: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-blue-400"
                    placeholder="20 SEP - 9:40"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-0.5">Medio Llegada</label>
                  <input
                    type="text"
                    value={destForm.arrivalTransport || ''}
                    onChange={(e) => setDestForm({ ...destForm, arrivalTransport: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 text-white uppercase text-xs focus:outline-none focus:border-blue-400"
                    placeholder="CRUCERO"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-0.5">Partida (Fecha & Hora)</label>
                  <input
                    type="text"
                    value={destForm.departureDateTime || ''}
                    onChange={(e) => setDestForm({ ...destForm, departureDateTime: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-blue-400"
                    placeholder="22 SEP - 20:00"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-0.5">Medio Partida</label>
                  <input
                    type="text"
                    value={destForm.departureTransport || ''}
                    onChange={(e) => setDestForm({ ...destForm, departureTransport: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 text-white uppercase text-xs focus:outline-none focus:border-blue-400"
                    placeholder="AVIÓN - TAP"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-1">
                <div className="col-span-2">
                  <label className="text-slate-400 block mb-0.5">Hospedaje</label>
                  <input
                    type="text"
                    value={destForm.lodgingName || ''}
                    onChange={(e) => setDestForm({ ...destForm, lodgingName: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 text-white uppercase text-xs focus:outline-none focus:border-blue-400"
                    placeholder="VIA GERMANICO 5"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-0.5">Cuenta con Auto?</label>
                  <select
                    value={destForm.hasCar ? 'si' : 'no'}
                    onChange={(e) => setDestForm({ ...destForm, hasCar: e.target.value === 'si' })}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-2 py-1.5 text-white text-xs focus:outline-none focus:border-blue-400"
                  >
                    <option value="si" className="bg-[#0c0d14] text-white">SÍ</option>
                    <option value="no" className="bg-[#0c0d14] text-white">NO</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs transition-all shadow-lg shadow-amber-600/25 border border-amber-400/40 mt-2"
            >
              Guardar Ficha Turística de Destino
            </button>
          </form>
        )}

        {/* 3. ATTRACTION FORM */}
        {modalType === 'attraction' && (
          <form onSubmit={handleAttrSubmit} className="space-y-4 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Destino de la Atracción</label>
              <select
                value={targetDestId || ''}
                onChange={(e) => setTargetDestId(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white backdrop-blur-md focus:outline-none focus:border-blue-400"
              >
                {destinations.map((d) => (
                  <option key={d.id} value={d.id} className="bg-[#0c0d14] text-white">
                    {d.countryFlag} {d.cityName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-400 block">Nombre del Lugar / Monumento</label>
                {isFetchingAttrPhoto && (
                  <span className="text-[10px] text-blue-400 flex items-center gap-1 font-mono-code">
                    <Loader2 className="w-3 h-3 animate-spin" /> Buscando foto en Google...
                  </span>
                )}
                {!isFetchingAttrPhoto && attrPhotoStatus && (
                  <span className="text-[10px] text-emerald-400 font-mono-code font-bold">
                    {attrPhotoStatus}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={attrForm.name || ''}
                  onChange={(e) => setAttrForm({ ...attrForm, name: e.target.value })}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="Ej: COLISEO, SAGRADA FAMILIA..."
                />
                <button
                  type="button"
                  onClick={handleManualSearchAttrPhoto}
                  disabled={isFetchingAttrPhoto || !attrForm.name?.trim()}
                  className="px-3 py-2 rounded-xl bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-400/40 text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0 disabled:opacity-40"
                  title="Buscar foto en Google automáticamente"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Google Foto</span>
                </button>
              </div>
              <p className="text-[10px] text-slate-400 mt-1 font-mono-code">
                ⚡ Se busca y carga automáticamente la 1ª foto de Google al escribir el nombre.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-400 block">Foto de la Tarjeta</label>
                <button
                  type="button"
                  onClick={() => setIsAttrPhotoPickerOpen(true)}
                  className="text-[10px] text-amber-400 hover:text-amber-300 font-mono-code flex items-center gap-1"
                >
                  <Camera className="w-3 h-3" /> Elegir otra foto / Galería
                </button>
              </div>

              {/* Photo Preview */}
              {attrForm.image && (
                <div className="relative h-28 rounded-xl overflow-hidden border border-white/15 mb-2 bg-black/40 group">
                  <img
                    src={attrForm.image}
                    alt={attrForm.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-between p-2.5">
                    <span className="text-[11px] font-bold text-white uppercase font-mono-code">
                      {attrForm.name || 'Vista Previa'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAttrPhotoPickerOpen(true)}
                      className="px-2.5 py-1 rounded-lg bg-black/70 hover:bg-amber-600 backdrop-blur-md text-[10px] font-bold text-white border border-white/20 transition-all flex items-center gap-1"
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      <span>Cambiar</span>
                    </button>
                  </div>
                </div>
              )}

              <input
                type="url"
                value={attrForm.image || ''}
                onChange={(e) => setAttrForm({ ...attrForm, image: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-[11px] focus:outline-none focus:border-blue-400 backdrop-blur-md font-mono-code"
                placeholder="URL de la imagen"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Categoría</label>
                <select
                  value={attrForm.category}
                  onChange={(e) => setAttrForm({ ...attrForm, category: e.target.value as any })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white backdrop-blur-md focus:outline-none focus:border-blue-400"
                >
                  <option value="monument" className="bg-[#0c0d14] text-white">Monumento</option>
                  <option value="museum" className="bg-[#0c0d14] text-white">Museo</option>
                  <option value="viewpoint" className="bg-[#0c0d14] text-white">Mirador / Vista</option>
                  <option value="walk" className="bg-[#0c0d14] text-white">Paseo / Barrio</option>
                  <option value="food" className="bg-[#0c0d14] text-white">Gastronomía</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Tiempo Estimado</label>
                <input
                  type="text"
                  value={attrForm.recommendedDuration || ''}
                  onChange={(e) => setAttrForm({ ...attrForm, recommendedDuration: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="2.5 horas"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Consejo de Viaje / Audio-Tip</label>
              <textarea
                value={attrForm.audioGuideTip || ''}
                onChange={(e) => setAttrForm({ ...attrForm, audioGuideTip: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-blue-400 backdrop-blur-md"
                rows={2}
                placeholder="Llegar 15 minutos antes con la reserva digital..."
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs transition-all shadow-lg shadow-purple-600/25 border border-purple-400/40 mt-2"
            >
              Agregar Lugar a Recorrer
            </button>
          </form>
        )}

        {/* 4. ACTIVITY ITINERARY FORM */}
        {modalType === 'activity' && (
          <form onSubmit={handleActSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Nº de Día</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={actForm.dayIndex ?? ''}
                  onChange={(e) => setActForm({ ...actForm, dayIndex: Number(e.target.value) })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code focus:outline-none focus:border-blue-400 backdrop-blur-md"
                />
              </div>
              <div className="col-span-2">
                <label className="text-slate-400 block mb-1">Fecha (Formato)</label>
                <input
                  type="text"
                  value={actForm.dateFormatted || ''}
                  onChange={(e) => setActForm({ ...actForm, dateFormatted: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="Jueves 24 Sep"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Hora</label>
                <input
                  type="text"
                  value={actForm.time || ''}
                  onChange={(e) => setActForm({ ...actForm, time: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="10:00"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Categoría</label>
                <select
                  value={actForm.category}
                  onChange={(e) => setActForm({ ...actForm, category: e.target.value as any })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white backdrop-blur-md focus:outline-none focus:border-blue-400"
                >
                  <option value="attraction" className="bg-[#0c0d14] text-white">Atracción</option>
                  <option value="flight" className="bg-[#0c0d14] text-white">Vuelo</option>
                  <option value="stay" className="bg-[#0c0d14] text-white">Hospedaje</option>
                  <option value="cruise" className="bg-[#0c0d14] text-white">Crucero</option>
                  <option value="transport" className="bg-[#0c0d14] text-white">Traslado</option>
                  <option value="meal" className="bg-[#0c0d14] text-white">Comida / Gastronomía</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Título de la Actividad</label>
              <input
                type="text"
                value={actForm.title || ''}
                onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-blue-400 backdrop-blur-md"
                placeholder="Visita guiada al Coliseo y Foro Romano"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Ubicación / Dirección</label>
              <input
                type="text"
                value={actForm.location || ''}
                onChange={(e) => setActForm({ ...actForm, location: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-400 backdrop-blur-md"
                placeholder="Piazza del Colosseo, Roma"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-all shadow-lg shadow-emerald-600/25 border border-emerald-400/40 mt-2"
            >
              Agregar al Itinerario
            </button>
          </form>
        )}

        {/* 5. DOCUMENT FORM */}
        {modalType === 'document' && (
          <form onSubmit={handleDocSubmit} className="space-y-4 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Título del Documento</label>
              <input
                type="text"
                value={docForm.title || ''}
                onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-blue-400 backdrop-blur-md"
                placeholder="Voucher Reserva Hotel"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Tipo</label>
                <select
                  value={docForm.type}
                  onChange={(e) => setDocForm({ ...docForm, type: e.target.value as any })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white backdrop-blur-md focus:outline-none focus:border-blue-400"
                >
                  <option value="hotel" className="bg-[#0c0d14] text-white">Hotel</option>
                  <option value="flight" className="bg-[#0c0d14] text-white">Vuelo</option>
                  <option value="cruise" className="bg-[#0c0d14] text-white">Crucero</option>
                  <option value="insurance" className="bg-[#0c0d14] text-white">Seguro Médico</option>
                  <option value="car" className="bg-[#0c0d14] text-white">Alquiler Auto</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Código de Reserva</label>
                <input
                  type="text"
                  value={docForm.confirmationNumber || ''}
                  onChange={(e) => setDocForm({ ...docForm, confirmationNumber: e.target.value.toUpperCase() })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-mono-code font-bold uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="BK-ROM-7729"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Subtítulo / Hotel o Servicio</label>
              <input
                type="text"
                value={docForm.subtitle || ''}
                onChange={(e) => setDocForm({ ...docForm, subtitle: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-400 backdrop-blur-md"
                placeholder="Via Germanico 5, Rione Prati"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Nombre del Titular</label>
                <input
                  type="text"
                  value={docForm.passengerName || ''}
                  onChange={(e) => setDocForm({ ...docForm, passengerName: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white uppercase focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="AGUSTIN LAUDA"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Vigencia / Fechas</label>
                <input
                  type="text"
                  value={docForm.validDates || ''}
                  onChange={(e) => setDocForm({ ...docForm, validDates: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-400 backdrop-blur-md"
                  placeholder="20 - 22 SEP 2026"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition-all shadow-lg shadow-cyan-600/25 border border-cyan-400/40 mt-2"
            >
              Guardar en Billetera Digital
            </button>
          </form>
        )}
      </div>

      {/* Photo Picker Modal for Destination Creation */}
      <PhotoPickerModal
        isOpen={isPhotoPickerOpen}
        currentPhotoUrl={destForm.heroImage}
        destinationName={destForm.cityName}
        countryFlag={destForm.countryFlag}
        onClose={() => setIsPhotoPickerOpen(false)}
        onSelectPhoto={(newUrl) => {
          setDestForm((prev) => ({ ...prev, heroImage: newUrl }));
          setIsPhotoPickerOpen(false);
        }}
      />

      {/* Photo Picker Modal for Attraction Creation */}
      <PhotoPickerModal
        isOpen={isAttrPhotoPickerOpen}
        currentPhotoUrl={attrForm.image}
        destinationName={attrForm.name || 'Atracción'}
        countryFlag="📸"
        onClose={() => setIsAttrPhotoPickerOpen(false)}
        onSelectPhoto={(newUrl) => {
          lastSearchedName.current = attrForm.name?.trim() || '';
          setAttrForm((prev) => ({ ...prev, image: newUrl }));
          setAttrPhotoStatus('Foto seleccionada');
          setIsAttrPhotoPickerOpen(false);
        }}
      />
    </div>
  );
};
