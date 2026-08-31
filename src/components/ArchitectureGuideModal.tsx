import React, { useState } from 'react';
import { X, Code2, Smartphone, Layers, Database, Palette, Cpu, Copy, Check } from 'lucide-react';

interface ArchitectureGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ArchitectureGuideModal: React.FC<ArchitectureGuideModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'flutter' | 'react_native' | 'ux_design'>('flutter');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(key);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const FLUTTER_CODE_STRUCTURE = `lib/
├── main.dart                      # App entry point + Theme + Providers
├── core/
│   ├── constants/
│   │   ├── app_colors.dart        # Deep Navy (#040E25), Slate Dark, Emerald
│   │   └── app_typography.dart    # JetBrains Mono & Outfit text styles
│   ├── network/
│   │   └── weather_client.dart    # OpenMeteo live API + Offline Interceptor
│   ├── storage/
│   │   └── local_storage.dart     # Hive / Isar / SQLite for 100% offline sync
│   └── utils/
│       └── iata_coordinates.dart  # Geodesic flight path calculator
├── models/
│   ├── flight_model.dart          # Freezed / JsonSerializable
│   ├── destination_model.dart
│   ├── attraction_model.dart
│   └── document_pass_model.dart
├── bloc/                          # or Riverpod Notifiers
│   ├── trip_bloc.dart             # Flights & Destinations State
│   ├── itinerary_bloc.dart        # Chronological day-by-day stream
│   └── offline_sync_bloc.dart     # Connectivity & Local cache hydration
└── presentation/
    ├── screens/
    │   ├── boarding_pass_screen.dart # Horizontal & Vertical Wallet View
    │   ├── destination_hub_screen.dart # Roma/Lisboa Hero + Details + Grid
    │   ├── itinerary_timeline_screen.dart
    │   └── digital_wallet_screen.dart
    └── widgets/
        ├── boarding_pass_card.dart
        ├── world_map_flight_painter.dart # CustomPainter for Geodesic Flight Arc
        ├── trip_details_summary.dart
        ├── attraction_photo_card.dart
        └── weather_forecast_chip.dart`;

  const REACT_NATIVE_CODE_STRUCTURE = `app/ (or src/)
├── index.tsx                      # Root Tab Navigation
├── _layout.tsx                    # Dark Mode Provider & Fonts setup
├── types/
│   └── trip.ts                    # TypeScript Interfaces (Flight, Dest, Pass)
├── services/
│   ├── storage.ts                 # MMKV / AsyncStorage Offline Persistence
│   ├── weather.ts                 # Live OpenMeteo with cached fallbacks
│   └── exchangeRate.ts            # Currency Converter Engine
├── store/
│   └── useTripStore.ts            # Zustand with persist middleware
├── components/
│   ├── BoardingPass/
│   │   ├── BoardingCardLandscape.tsx # Tear-off ticket with SVG map
│   │   ├── BoardingCardWallet.tsx    # Mobile vertical pass with QR
│   │   └── FlightPathCanvas.tsx     # React Native Skia / SVG Arc
│   ├── Destination/
│   │   ├── DestinationHero.tsx      # High-res photo + Flag Pill + Dates
│   │   ├── TravelDetailsGrid.tsx    # Llegada, Partida, Medio, Auto, Hospedaje
│   │   └── AttractionGridCard.tsx   # 2x2 Photo Cards with Visited toggle
│   ├── Timeline/
│   │   └── ChronoActivityItem.tsx
│   └── Wallet/
│       └── QrVoucherCard.tsx
└── theme/
    └── colors.ts                  # Background: #040e25, Surface: #091b3f`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="glass bg-[#090b14]/90 border border-white/15 rounded-3xl max-w-3xl w-full p-6 shadow-2xl relative my-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-blue-500/20 border border-blue-400/30 text-blue-400 backdrop-blur-md">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-wide">
                Arquitectura Móvil & Esquema UI/UX
              </h3>
              <p className="text-xs text-slate-400">
                Estructura modular recomendada para Flutter & React Native
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 text-slate-400 hover:text-white transition-all border border-white/10 backdrop-blur-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-2 mb-5 border-b border-white/10 pb-3">
          <button
            onClick={() => setActiveTab('flutter')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 backdrop-blur-md ${
              activeTab === 'flutter'
                ? 'bg-blue-600/90 text-white shadow-lg shadow-blue-600/25 border border-blue-400/50'
                : 'bg-white/5 text-slate-400 hover:text-slate-200 border border-white/10'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Estructura Flutter (Clean Arch + Bloc)</span>
          </button>

          <button
            onClick={() => setActiveTab('react_native')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 backdrop-blur-md ${
              activeTab === 'react_native'
                ? 'bg-blue-600/90 text-white shadow-lg shadow-blue-600/25 border border-blue-400/50'
                : 'bg-white/5 text-slate-400 hover:text-slate-200 border border-white/10'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>React Native (Expo + Zustand)</span>
          </button>

          <button
            onClick={() => setActiveTab('ux_design')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 backdrop-blur-md ${
              activeTab === 'ux_design'
                ? 'bg-blue-600/90 text-white shadow-lg shadow-blue-600/25 border border-blue-400/50'
                : 'bg-white/5 text-slate-400 hover:text-slate-200 border border-white/10'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Tokens UI/UX & Modo Offline</span>
          </button>
        </div>

        {/* Content Tabs */}
        {activeTab === 'flutter' && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-mono-code text-[11px]">
                Estructura de Directorios para Flutter 3.x
              </span>
              <button
                onClick={() => handleCopy('flutter', FLUTTER_CODE_STRUCTURE)}
                className="text-blue-400 hover:text-blue-300 flex items-center gap-1 font-mono-code text-[11px] transition-colors"
              >
                {copiedCode === 'flutter' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === 'flutter' ? 'Copiado' : 'Copiar Árbol'}</span>
              </button>
            </div>

            <pre className="bg-black/50 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-slate-300 font-mono-code text-[11px] overflow-x-auto max-h-80 leading-relaxed">
              {FLUTTER_CODE_STRUCTURE}
            </pre>

            <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-slate-300 space-y-2">
              <span className="font-bold text-white block">Recomendaciones de Librerías Flutter:</span>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-300">
                <li><strong className="text-blue-400">flutter_bloc / riverpod:</strong> Para manejo reactivo de vuelos, atracción completada y filtros.</li>
                <li><strong className="text-blue-400">hive_flutter / isar:</strong> Base de datos local ultra veloz sin conexión a internet.</li>
                <li><strong className="text-blue-400">qr_flutter:</strong> Generación instantánea de códigos QR para pases de abordar y vouchers.</li>
                <li><strong className="text-blue-400">CustomPainter:</strong> Renderizado del mapa mundial y arco de vuelo geodésico (GRU ➔ LIS).</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'react_native' && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-mono-code text-[11px]">
                Estructura Modular para React Native / Expo Router
              </span>
              <button
                onClick={() => handleCopy('rn', REACT_NATIVE_CODE_STRUCTURE)}
                className="text-blue-400 hover:text-blue-300 flex items-center gap-1 font-mono-code text-[11px] transition-colors"
              >
                {copiedCode === 'rn' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === 'rn' ? 'Copiado' : 'Copiar Árbol'}</span>
              </button>
            </div>

            <pre className="bg-black/50 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-slate-300 font-mono-code text-[11px] overflow-x-auto max-h-80 leading-relaxed">
              {REACT_NATIVE_CODE_STRUCTURE}
            </pre>

            <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-slate-300 space-y-2">
              <span className="font-bold text-white block">Recomendaciones React Native:</span>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-300">
                <li><strong className="text-cyan-400">zustand + react-native-mmkv:</strong> Estado global sincronizado instantáneamente al almacenamiento offline nativo.</li>
                <li><strong className="text-cyan-400">react-native-svg / @shopify/react-native-skia:</strong> Para el mapa vectorizado y animación del avión.</li>
                <li><strong className="text-cyan-400">expo-camera / react-native-qrcode-svg:</strong> Manejo de vouchers y tarjetas de embarque.</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'ux_design' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 space-y-2">
                <h4 className="font-bold text-white text-xs flex items-center gap-2">
                  <Palette className="w-3.5 h-3.5 text-amber-400" />
                  <span>Paleta Frosted Glass & Dark Mode</span>
                </h4>
                <div className="space-y-1 text-[11px] text-slate-300">
                  <p>• <strong>Deep Navy & Obsidian Canvas:</strong> <code className="text-blue-400 font-mono-code">#030308</code> a <code className="text-blue-400 font-mono-code">#080c1d</code></p>
                  <p>• <strong>Frosted Glass Panels:</strong> <code className="text-slate-400 font-mono-code">rgba(255,255,255,0.06)</code> con <code className="text-slate-400 font-mono-code">backdrop-blur-xl</code></p>
                  <p>• <strong>High Contrast Typography:</strong> JetBrains Mono para códigos IATA y horas; Outfit para títulos.</p>
                  <p>• <strong>Accent Highlights:</strong> Emerald (#34D399) para estado activo, Amber (#FBBF24) para tips.</p>
                </div>
              </div>

              <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 space-y-2">
                <h4 className="font-bold text-white text-xs flex items-center gap-2">
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Estrategia 100% Offline-First</span>
                </h4>
                <div className="space-y-1 text-[11px] text-slate-300">
                  <p>• <strong>Cache-First Strategy:</strong> Todos los vuelos, fichas de destinos y fotos cacheados localmente.</p>
                  <p>• <strong>Export/Import JSON:</strong> Permite respaldo instantáneo y migración entre dispositivos.</p>
                  <p>• <strong>QR Offline:</strong> Todos los códigos de barra y QR se renderizan matemáticamente sin conexión.</p>
                  <p>• <strong>Clima con fallback:</strong> Si no hay red, muestra el último pronóstico registrado.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs transition-colors shadow-lg shadow-blue-600/25"
          >
            Entendido, Continuar
          </button>
        </div>
      </div>
    </div>
  );
};
