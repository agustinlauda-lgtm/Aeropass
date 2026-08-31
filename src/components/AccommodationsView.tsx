import React, { useState } from 'react';
import {
  Building2,
  Hotel,
  Home,
  Ship,
  MapPin,
  Calendar,
  Clock,
  KeyRound,
  Wifi,
  Car,
  Coffee,
  Phone,
  Mail,
  ExternalLink,
  Copy,
  Check,
  Plus,
  Trash2,
  Edit3,
  QrCode,
  Sparkles,
  Search,
  Camera,
  ArrowUp,
  ArrowDown,
  Layers,
  CheckCircle2,
  ShieldCheck,
  Flame,
  Waves,
  Utensils,
  Wind,
  Info,
  X,
} from 'lucide-react';
import { Accommodation } from '../types/trip';
import { PhotoPickerModal } from './PhotoPickerModal';
import { CountryFlagBadge } from './CountryFlagBadge';

interface AccommodationsViewProps {
  accommodations: Accommodation[];
  onAddAccommodation?: () => void;
  onUpdateAccommodation: (accommodation: Accommodation) => void;
  onDeleteAccommodation: (id: string) => void;
  onReorderAccommodations?: (reordered: Accommodation[]) => void;
  onSaveNewAccommodation?: (newStay: Accommodation) => void;
  onOpenDocumentsWallet?: () => void;
}

export const AccommodationsView: React.FC<AccommodationsViewProps> = ({
  accommodations,
  onUpdateAccommodation,
  onDeleteAccommodation,
  onReorderAccommodations,
  onSaveNewAccommodation,
}) => {
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'completed'>('all');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [selectedVoucherStay, setSelectedVoucherStay] = useState<Accommodation | null>(null);
  const [editingStay, setEditingStay] = useState<Accommodation | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [photoPickerStay, setPhotoPickerStay] = useState<Accommodation | null>(null);

  // New Stay Form State
  const [newStayForm, setNewStayForm] = useState<Partial<Accommodation>>({
    name: '',
    type: 'hotel',
    destinationCity: '',
    destinationCountry: '',
    address: '',
    heroImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1200&auto=format&fit=crop',
    checkInDate: '03 SEP 2026',
    checkInTime: '14:00',
    checkOutDate: '07 SEP 2026',
    checkOutTime: '11:00',
    nights: 4,
    confirmationCode: '',
    bookingProvider: 'Booking.com',
    guestName: 'AGUSTIN LAUDA',
    roomType: 'Habitación Doble',
    guestsCount: 2,
    hasCarParking: false,
    hasBreakfast: true,
    hasWifi: true,
    hasAirConditioning: true,
    amenities: ['WiFi Gratis', 'Desayuno Incluido', 'Aire Acondicionado'],
    status: 'confirmed',
    notes: '',
  });

  const handleCopyText = (text: string, fieldKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'apartment':
      case 'airbnb':
        return Home;
      case 'cruise_cabin':
        return Ship;
      case 'resort':
      case 'villa':
        return Waves;
      default:
        return Hotel;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'apartment':
        return 'Apartamento';
      case 'airbnb':
        return 'Airbnb';
      case 'cruise_cabin':
        return 'Camarote de Crucero';
      case 'resort':
        return 'Resort & Spa';
      case 'villa':
        return 'Villa';
      case 'hostel':
        return 'Hostel';
      default:
        return 'Hotel';
    }
  };

  const handleMoveStay = (index: number, direction: 'up' | 'down') => {
    if (!onReorderAccommodations) return;
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= accommodations.length) return;

    const updated = [...accommodations];
    const [moved] = updated.splice(index, 1);
    updated.splice(newIndex, 0, moved);
    onReorderAccommodations(updated);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStay) return;
    onUpdateAccommodation(editingStay);
    setEditingStay(null);
  };

  const handleCreateNewStay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStayForm.name || !newStayForm.destinationCity) return;

    const created: Accommodation = {
      id: `stay-${Date.now()}`,
      name: newStayForm.name || 'Nuevo Alojamiento',
      type: newStayForm.type || 'hotel',
      destinationCity: newStayForm.destinationCity || 'Ciudad',
      destinationCountry: newStayForm.destinationCountry || '',
      countryFlag: newStayForm.countryFlag || '',
      address: newStayForm.address || '',
      heroImage: newStayForm.heroImage || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1200&auto=format&fit=crop',
      checkInDate: newStayForm.checkInDate || '01 SEP 2026',
      checkInTime: newStayForm.checkInTime || '14:00',
      checkOutDate: newStayForm.checkOutDate || '05 SEP 2026',
      checkOutTime: newStayForm.checkOutTime || '11:00',
      nights: Number(newStayForm.nights) || 1,
      confirmationCode: newStayForm.confirmationCode || `CONF-${Math.floor(100000 + Math.random() * 900000)}`,
      bookingProvider: newStayForm.bookingProvider || 'Booking.com',
      guestName: newStayForm.guestName || 'AGUSTIN LAUDA',
      roomType: newStayForm.roomType || 'Habitación Standard',
      guestsCount: Number(newStayForm.guestsCount) || 2,
      hasCarParking: !!newStayForm.hasCarParking,
      hasBreakfast: !!newStayForm.hasBreakfast,
      hasWifi: newStayForm.hasWifi !== false,
      hasAirConditioning: !!newStayForm.hasAirConditioning,
      hasKitchen: !!newStayForm.hasKitchen,
      hasPool: !!newStayForm.hasPool,
      amenities: newStayForm.amenities || ['WiFi Gratis', 'Aire Acondicionado'],
      totalPrice: newStayForm.totalPrice || '',
      currency: newStayForm.currency || 'EUR',
      isPaid: true,
      contactPhone: newStayForm.contactPhone || '',
      contactEmail: newStayForm.contactEmail || '',
      accessCode: newStayForm.accessCode || '',
      wifiNetwork: newStayForm.wifiNetwork || '',
      wifiPassword: newStayForm.wifiPassword || '',
      notes: newStayForm.notes || '',
      status: newStayForm.status || 'confirmed',
      qrPayload: `HOTEL-${newStayForm.confirmationCode || 'PASS'}-${newStayForm.name}-${newStayForm.guestName}`,
    };

    if (onSaveNewAccommodation) {
      onSaveNewAccommodation(created);
    } else {
      onUpdateAccommodation(created);
    }

    setIsAddModalOpen(false);
    // Reset form
    setNewStayForm({
      name: '',
      type: 'hotel',
      destinationCity: '',
      destinationCountry: '',
      address: '',
      heroImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1200&auto=format&fit=crop',
      checkInDate: '03 SEP 2026',
      checkInTime: '14:00',
      checkOutDate: '07 SEP 2026',
      checkOutTime: '11:00',
      nights: 4,
      confirmationCode: '',
      bookingProvider: 'Booking.com',
      guestName: 'AGUSTIN LAUDA',
      roomType: 'Habitación Doble',
      guestsCount: 2,
      hasCarParking: false,
      hasBreakfast: true,
      hasWifi: true,
      hasAirConditioning: true,
      amenities: ['WiFi Gratis', 'Desayuno Incluido', 'Aire Acondicionado'],
      status: 'confirmed',
      notes: '',
    });
  };

  const totalNights = accommodations.reduce((acc, curr) => acc + (curr.nights || 0), 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Stats Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900/90 via-indigo-950/40 to-slate-900/90 border border-indigo-500/20 p-5 sm:p-6 backdrop-blur-xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                Estadías & Hoteles
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {accommodations.length} alojamientos
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2.5">
              <span>Alojamientos del Viaje</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Vouchers de reserva, direcciones con Google Maps, códigos de acceso/portero, claves WiFi y detalles de check-in.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-add-new-accommodation"
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs sm:text-sm font-semibold tracking-wide shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar Alojamiento</span>
            </button>
          </div>
        </div>

        {/* Quick Highlights Row */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 mt-5 pt-4 border-t border-white/10">
          <div className="bg-white/5 rounded-2xl p-3 border border-white/5 text-center sm:text-left">
            <span className="text-[10px] sm:text-xs text-slate-400 font-mono block">TOTAL ESTADÍAS</span>
            <span className="text-lg sm:text-2xl font-black text-indigo-300">{accommodations.length}</span>
          </div>
          <div className="bg-white/5 rounded-2xl p-3 border border-white/5 text-center sm:text-left">
            <span className="text-[10px] sm:text-xs text-slate-400 font-mono block">NOCHES DE ALOJAMIENTO</span>
            <span className="text-lg sm:text-2xl font-black text-emerald-400">{totalNights} noches</span>
          </div>
          <div className="bg-white/5 rounded-2xl p-3 border border-white/5 text-center sm:text-left">
            <span className="text-[10px] sm:text-xs text-slate-400 font-mono block">CONFIRMACIONES</span>
            <span className="text-lg sm:text-2xl font-black text-amber-300">100% OK</span>
          </div>
        </div>
      </div>

      {/* Accommodations List */}
      <div className="space-y-6">
        {accommodations.map((stay, index) => {
          const TypeIcon = getTypeIcon(stay.type);
          const typeLabel = getTypeLabel(stay.type);
          const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${stay.name}, ${stay.address}`
          )}`;

          return (
            <div
              key={stay.id}
              id={`accommodation-card-${stay.id}`}
              className="rounded-3xl bg-[#090b14]/90 border border-white/10 overflow-hidden shadow-2xl backdrop-blur-xl transition-all hover:border-indigo-500/30"
            >
              {/* Card Hero Image Header */}
              <div className="relative h-48 sm:h-56 w-full overflow-hidden group">
                <img
                  src={stay.heroImage}
                  alt={stay.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090b14] via-[#090b14]/50 to-black/40" />

                {/* Top Badges */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-xl bg-black/60 backdrop-blur-md border border-white/20 text-white text-xs font-mono font-semibold flex items-center gap-1.5 shadow-lg">
                      <TypeIcon className="w-3.5 h-3.5 text-indigo-400" />
                      {typeLabel}
                    </span>
                    {stay.bookingProvider && (
                      <span className="px-2.5 py-1 rounded-xl bg-indigo-500/80 backdrop-blur-md text-white text-[11px] font-mono font-bold shadow-md">
                        {stay.bookingProvider}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md rounded-xl p-1 border border-white/15">
                    {onReorderAccommodations && (
                      <>
                        <button
                          onClick={() => handleMoveStay(index, 'up')}
                          disabled={index === 0}
                          title="Subir"
                          className="p-1 rounded-lg hover:bg-white/20 text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveStay(index, 'down')}
                          disabled={index === accommodations.length - 1}
                          title="Bajar"
                          className="p-1 rounded-lg hover:bg-white/20 text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => setPhotoPickerStay(stay)}
                      title="Cambiar foto con Google / Unsplash"
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5 text-amber-300" />
                    </button>
                    <button
                      onClick={() => setEditingStay(stay)}
                      title="Editar datos del alojamiento"
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-blue-300" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`¿Eliminar la estadía "${stay.name}"?`)) {
                          onDeleteAccommodation(stay.id);
                        }
                      }}
                      title="Eliminar alojamiento"
                      className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/40 text-red-300 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Bottom Overlay Title on Image */}
                <div className="absolute bottom-4 left-4 right-4 z-10">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-base">{stay.countryFlag || '📍'}</span>
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-indigo-300">
                      {stay.destinationCity}{stay.destinationCountry ? `, ${stay.destinationCountry}` : ''}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight drop-shadow-md">
                    {stay.name}
                  </h2>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 sm:p-6 space-y-5">
                {/* Check-in / Check-out Timeline Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-mono font-semibold">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>CHECK-IN</span>
                    </div>
                    <p className="text-sm font-bold text-white">{stay.checkInDate}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3 text-slate-500" />
                      Desde las {stay.checkInTime} hs
                    </p>
                  </div>

                  <div className="flex flex-col justify-center items-center py-2 sm:py-0 border-y sm:border-y-0 sm:border-x border-white/5 text-center">
                    <span className="px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-mono font-bold">
                      {stay.nights} {stay.nights === 1 ? 'Noche' : 'Noches'}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-1 font-mono">
                      {stay.roomType || 'Habitación'}
                    </span>
                  </div>

                  <div className="space-y-1 sm:text-right">
                    <div className="flex items-center gap-1.5 sm:justify-end text-rose-400 text-xs font-mono font-semibold">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>CHECK-OUT</span>
                    </div>
                    <p className="text-sm font-bold text-white">{stay.checkOutDate}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-1 sm:justify-end font-mono">
                      <Clock className="w-3 h-3 text-slate-500" />
                      Hasta las {stay.checkOutTime} hs
                    </p>
                  </div>
                </div>

                {/* Key Access & Details Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Address & Navigation */}
                  <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono mb-1">
                        <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                        <span>DIRECCIÓN DEL LUGAR</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-200 font-medium leading-relaxed">
                        {stay.address || 'Dirección a confirmar'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 py-2 px-3 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-400/30 text-indigo-300 hover:text-indigo-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Abrir en Google Maps</span>
                      </a>
                      <button
                        onClick={() => handleCopyText(stay.address, `addr-${stay.id}`)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-mono flex items-center gap-1 transition-all"
                        title="Copiar dirección"
                      >
                        {copiedField === `addr-${stay.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Confirmation & Access Keys */}
                  <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-400 font-mono flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          LOCALIZADOR / CONFIRMACIÓN
                        </span>
                        <button
                          onClick={() => handleCopyText(stay.confirmationCode, `conf-${stay.id}`)}
                          className="text-[11px] text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-1"
                        >
                          {copiedField === `conf-${stay.id}` ? (
                            <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                              <Check className="w-3 h-3" /> Copiado
                            </span>
                          ) : (
                            <span className="flex items-center gap-0.5">
                              <Copy className="w-3 h-3" /> Copiar
                            </span>
                          )}
                        </button>
                      </div>
                      <p className="text-base sm:text-lg font-black font-mono text-white tracking-wider">
                        {stay.confirmationCode || 'SIN CÓDIGO'}
                      </p>
                      <p className="text-xs text-slate-400 font-mono mt-0.5">
                        Titular: <strong className="text-slate-200">{stay.guestName}</strong> ({stay.guestsCount || 2} huéspedes)
                      </p>
                    </div>

                    {/* Quick Access Badges (Door code / WiFi) */}
                    <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                      {stay.accessCode ? (
                        <button
                          onClick={() => handleCopyText(stay.accessCode || '', `code-${stay.id}`)}
                          className="flex-1 py-1.5 px-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-300 text-xs font-mono font-bold flex items-center justify-between transition-all hover:bg-amber-500/20"
                          title="Click para copiar código de acceso"
                        >
                          <span className="flex items-center gap-1 truncate">
                            <KeyRound className="w-3 h-3 shrink-0" />
                            <span>Código: {stay.accessCode}</span>
                          </span>
                          {copiedField === `code-${stay.id}` ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      ) : null}

                      {stay.wifiPassword ? (
                        <button
                          onClick={() => handleCopyText(stay.wifiPassword || '', `wifi-${stay.id}`)}
                          className="flex-1 py-1.5 px-2.5 rounded-xl bg-blue-500/10 border border-blue-400/30 text-blue-300 text-xs font-mono font-bold flex items-center justify-between transition-all hover:bg-blue-500/20"
                          title="Click para copiar clave WiFi"
                        >
                          <span className="flex items-center gap-1 truncate">
                            <Wifi className="w-3 h-3 shrink-0" />
                            <span>WiFi: {stay.wifiPassword}</span>
                          </span>
                          {copiedField === `wifi-${stay.id}` ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      ) : null}

                      <button
                        onClick={() => setSelectedVoucherStay(stay)}
                        className="py-1.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
                      >
                        <QrCode className="w-3.5 h-3.5 text-indigo-300" />
                        <span>Voucher</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Amenities Chips */}
                {stay.amenities && stay.amenities.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {stay.hasBreakfast && (
                      <span className="px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-400/20 text-amber-300 text-[11px] font-mono flex items-center gap-1">
                        <Coffee className="w-3 h-3" /> Desayuno Incluido
                      </span>
                    )}
                    {stay.hasWifi && (
                      <span className="px-2.5 py-1 rounded-xl bg-blue-500/10 border border-blue-400/20 text-blue-300 text-[11px] font-mono flex items-center gap-1">
                        <Wifi className="w-3 h-3" /> WiFi
                      </span>
                    )}
                    {stay.hasCarParking && (
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 text-[11px] font-mono flex items-center gap-1">
                        <Car className="w-3 h-3" /> Estacionamiento
                      </span>
                    )}
                    {stay.hasAirConditioning && (
                      <span className="px-2.5 py-1 rounded-xl bg-cyan-500/10 border border-cyan-400/20 text-cyan-300 text-[11px] font-mono flex items-center gap-1">
                        <Wind className="w-3 h-3" /> Aire Acond.
                      </span>
                    )}
                    {stay.hasKitchen && (
                      <span className="px-2.5 py-1 rounded-xl bg-purple-500/10 border border-purple-400/20 text-purple-300 text-[11px] font-mono flex items-center gap-1">
                        <Utensils className="w-3 h-3" /> Cocina
                      </span>
                    )}
                    {stay.hasPool && (
                      <span className="px-2.5 py-1 rounded-xl bg-sky-500/10 border border-sky-400/20 text-sky-300 text-[11px] font-mono flex items-center gap-1">
                        <Waves className="w-3 h-3" /> Pileta & Spa
                      </span>
                    )}

                    {stay.amenities.map((am, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-[11px] font-mono"
                      >
                        {am}
                      </span>
                    ))}
                  </div>
                )}

                {/* Notes box */}
                {stay.notes && (
                  <div className="p-3 rounded-2xl bg-amber-500/5 border border-amber-500/15 flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-200/90 leading-relaxed">
                      {stay.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL 1: Digital Voucher & QR Check-in Pass */}
      {selectedVoucherStay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-3xl bg-[#0e101f] border border-indigo-500/30 p-6 shadow-2xl text-white space-y-5 animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setSelectedVoucherStay(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <span className="px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-mono font-bold uppercase tracking-wider">
                Voucher de Alojamiento
              </span>
              <h3 className="text-xl font-black mt-2">{selectedVoucherStay.name}</h3>
              <p className="text-xs text-slate-400 font-mono">
                {selectedVoucherStay.destinationCity} · {selectedVoucherStay.roomType}
              </p>
            </div>

            {/* QR High Contrast Box */}
            <div className="p-5 rounded-2xl bg-white flex flex-col items-center justify-center text-slate-900 shadow-xl">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                  selectedVoucherStay.qrPayload || selectedVoucherStay.confirmationCode
                )}`}
                alt="QR Voucher"
                className="w-44 h-44 rounded-lg shadow-sm"
              />
              <span className="text-xs font-mono font-bold tracking-widest mt-3 text-slate-800">
                {selectedVoucherStay.confirmationCode}
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                Escanear en recepción durante el check-in
              </span>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="text-slate-400">Titular</span>
                <span className="font-bold text-white">{selectedVoucherStay.guestName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="text-slate-400">Fechas</span>
                <span className="text-white font-medium">
                  {selectedVoucherStay.checkInDate} ➔ {selectedVoucherStay.checkOutDate}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="text-slate-400">Dirección</span>
                <span className="text-slate-200 text-right truncate max-w-[200px]">
                  {selectedVoucherStay.address}
                </span>
              </div>
              {selectedVoucherStay.contactPhone && (
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Teléfono</span>
                  <a
                    href={`tel:${selectedVoucherStay.contactPhone}`}
                    className="text-indigo-400 font-bold hover:underline"
                  >
                    {selectedVoucherStay.contactPhone}
                  </a>
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedVoucherStay(null)}
              className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-lg transition-all"
            >
              Cerrar Pase
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: Editar Alojamiento */}
      {editingStay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#090b14] border border-white/15 p-6 shadow-2xl text-white space-y-4 my-8">
            <button
              onClick={() => setEditingStay(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-indigo-400" />
              <h3 className="text-lg font-bold">Editar Alojamiento</h3>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Nombre del Hotel / Propiedad</label>
                <input
                  type="text"
                  value={editingStay.name}
                  onChange={(e) => setEditingStay({ ...editingStay, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Ciudad</label>
                  <input
                    type="text"
                    value={editingStay.destinationCity}
                    onChange={(e) => setEditingStay({ ...editingStay, destinationCity: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Tipo</label>
                  <select
                    value={editingStay.type}
                    onChange={(e) =>
                      setEditingStay({
                        ...editingStay,
                        type: e.target.value as any,
                      })
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  >
                    <option value="hotel">Hotel</option>
                    <option value="apartment">Apartamento</option>
                    <option value="airbnb">Airbnb</option>
                    <option value="cruise_cabin">Camarote Crucero</option>
                    <option value="resort">Resort & Spa</option>
                    <option value="villa">Villa</option>
                    <option value="hostel">Hostel</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Dirección Exacta</label>
                <input
                  type="text"
                  value={editingStay.address}
                  onChange={(e) => setEditingStay({ ...editingStay, address: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Check-In Fecha</label>
                  <input
                    type="text"
                    value={editingStay.checkInDate}
                    onChange={(e) => setEditingStay({ ...editingStay, checkInDate: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Check-In Hora</label>
                  <input
                    type="text"
                    value={editingStay.checkInTime}
                    onChange={(e) => setEditingStay({ ...editingStay, checkInTime: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Check-Out Fecha</label>
                  <input
                    type="text"
                    value={editingStay.checkOutDate}
                    onChange={(e) => setEditingStay({ ...editingStay, checkOutDate: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Check-Out Hora</label>
                  <input
                    type="text"
                    value={editingStay.checkOutTime}
                    onChange={(e) => setEditingStay({ ...editingStay, checkOutTime: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Código Reserva / PNR</label>
                  <input
                    type="text"
                    value={editingStay.confirmationCode}
                    onChange={(e) => setEditingStay({ ...editingStay, confirmationCode: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-mono font-bold focus:border-indigo-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Proveedor (Booking, Airbnb...)</label>
                  <input
                    type="text"
                    value={editingStay.bookingProvider || ''}
                    onChange={(e) => setEditingStay({ ...editingStay, bookingProvider: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Código Puerta / Portero</label>
                  <input
                    type="text"
                    value={editingStay.accessCode || ''}
                    onChange={(e) => setEditingStay({ ...editingStay, accessCode: e.target.value })}
                    placeholder="#4502"
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-amber-300 font-mono font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Clave WiFi</label>
                  <input
                    type="text"
                    value={editingStay.wifiPassword || ''}
                    onChange={(e) => setEditingStay({ ...editingStay, wifiPassword: e.target.value })}
                    placeholder="password123"
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-blue-300 font-mono font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Notas & Indicaciones Especiales</label>
                <textarea
                  rows={2}
                  value={editingStay.notes || ''}
                  onChange={(e) => setEditingStay({ ...editingStay, notes: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingStay(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-lg shadow-indigo-600/30"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Agregar Nuevo Alojamiento */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#090b14] border border-indigo-500/30 p-6 shadow-2xl text-white space-y-4 my-8">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Agregar Nuevo Alojamiento</h3>
                <p className="text-xs text-slate-400">Cargar estadía, hotel, apartamento o Airbnb</p>
              </div>
            </div>

            <form onSubmit={handleCreateNewStay} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Nombre del Hotel / Propiedad *</label>
                <input
                  type="text"
                  placeholder="ej. Hotel Duomo Milano"
                  value={newStayForm.name}
                  onChange={(e) => setNewStayForm({ ...newStayForm, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Ciudad *</label>
                  <input
                    type="text"
                    placeholder="ej. Milán"
                    value={newStayForm.destinationCity}
                    onChange={(e) => setNewStayForm({ ...newStayForm, destinationCity: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Tipo de Alojamiento</label>
                  <select
                    value={newStayForm.type}
                    onChange={(e) => setNewStayForm({ ...newStayForm, type: e.target.value as any })}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  >
                    <option value="hotel">Hotel</option>
                    <option value="apartment">Apartamento</option>
                    <option value="airbnb">Airbnb</option>
                    <option value="cruise_cabin">Camarote Crucero</option>
                    <option value="resort">Resort & Spa</option>
                    <option value="villa">Villa</option>
                    <option value="hostel">Hostel</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Dirección Completa</label>
                <input
                  type="text"
                  placeholder="ej. Piazza del Duomo 1, 20121 Milano MI, Italia"
                  value={newStayForm.address}
                  onChange={(e) => setNewStayForm({ ...newStayForm, address: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Check-In Fecha</label>
                  <input
                    type="text"
                    placeholder="04 SEP 2026"
                    value={newStayForm.checkInDate}
                    onChange={(e) => setNewStayForm({ ...newStayForm, checkInDate: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Check-Out Fecha</label>
                  <input
                    type="text"
                    placeholder="06 SEP 2026"
                    value={newStayForm.checkOutDate}
                    onChange={(e) => setNewStayForm({ ...newStayForm, checkOutDate: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Noches</label>
                  <input
                    type="number"
                    min="1"
                    value={newStayForm.nights}
                    onChange={(e) => setNewStayForm({ ...newStayForm, nights: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1 col-span-2">
                  <label className="text-slate-400 font-mono">Código de Reserva</label>
                  <input
                    type="text"
                    placeholder="ej. BK-MIL-8812"
                    value={newStayForm.confirmationCode}
                    onChange={(e) => setNewStayForm({ ...newStayForm, confirmationCode: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-mono font-bold focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Código Puerta / Portero</label>
                  <input
                    type="text"
                    placeholder="#1234"
                    value={newStayForm.accessCode || ''}
                    onChange={(e) => setNewStayForm({ ...newStayForm, accessCode: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-amber-300 font-mono font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-mono">Clave WiFi</label>
                  <input
                    type="text"
                    placeholder="wifiPass2026"
                    value={newStayForm.wifiPassword || ''}
                    onChange={(e) => setNewStayForm({ ...newStayForm, wifiPassword: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-blue-300 font-mono font-medium focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Notas o Indicaciones</label>
                <textarea
                  rows={2}
                  placeholder="Check-in automático, estacionamiento incluido, etc."
                  value={newStayForm.notes || ''}
                  onChange={(e) => setNewStayForm({ ...newStayForm, notes: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-medium focus:border-indigo-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-lg shadow-indigo-600/30"
                >
                  Crear Alojamiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Picker Modal for Accommodations */}
      {photoPickerStay && (
        <PhotoPickerModal
          isOpen={!!photoPickerStay}
          onClose={() => setPhotoPickerStay(null)}
          title={`Foto de ${photoPickerStay.name}`}
          currentImage={photoPickerStay.heroImage}
          queryKeywords={`${photoPickerStay.name} ${photoPickerStay.destinationCity} hotel`}
          onSelectPhoto={(newUrl) => {
            onUpdateAccommodation({
              ...photoPickerStay,
              heroImage: newUrl,
            });
            setPhotoPickerStay(null);
          }}
        />
      )}
    </div>
  );
};
