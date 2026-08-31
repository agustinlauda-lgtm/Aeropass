import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Share2, 
  X, 
  Copy, 
  Check, 
  QrCode, 
  Smartphone, 
  MessageCircle, 
  Download, 
  Globe, 
  Plane,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import { Flight, TrainJourney, Accommodation, Destination, DocumentPass, ItineraryActivity } from '../types/trip';

interface ShareTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripData: {
    flights: Flight[];
    trains: TrainJourney[];
    accommodations: Accommodation[];
    destinations: Destination[];
    documents: DocumentPass[];
    itinerary: ItineraryActivity[];
  };
  onShowToast: (message: string) => void;
}

export const ShareTripModal: React.FC<ShareTripModalProps> = ({
  isOpen,
  onClose,
  tripData,
  onShowToast
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<'whatsapp' | 'qr' | 'link'>('whatsapp');

  // Direct production URL of the app
  const appUrl = 'https://aeropass.vercel.app';

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(appUrl);
    setCopiedLink(true);
    onShowToast('¡Enlace de AeroPass copiado al portapapeles!');
    confetti({ particleCount: 40, spread: 60, origin: { y: 0.8 } });
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(
      `✈️ *Europa 2026: Lisboa + Crucero + Roma*\n\n` +
      `¡Hola! Acá tenemos el itinerario completo con todos los vuelos, hoteles, camarote del crucero Costa Fascinosa, trenes y reservas confirmadas:\n\n` +
      `🔗 *Abrir App:* ${appUrl}\n\n` +
      `📱 _Tip: Ábrelo en Safari o Chrome en tu teléfono y agrégalo a la pantalla de inicio._`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleDownloadBackup = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
      version: 2,
      exportedAt: new Date().toISOString(),
      tripTitle: 'EUROPA 2026: LISBOA + CRUCERO + ROMA',
      flights: tripData.flights,
      trains: tripData.trains,
      accommodations: tripData.accommodations,
      destinations: tripData.destinations,
      documents: tripData.documents,
      itinerary: tripData.itinerary,
    }, null, 2));
    
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `aeropass_viaje_europa_2026.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    onShowToast('¡Copia de seguridad descargada!');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-lg bg-[#0a0f1d] border border-blue-500/30 rounded-3xl p-5 sm:p-7 shadow-2xl overflow-hidden text-white my-8"
        >
          {/* Background Glow */}
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

          {/* Header */}
          <div className="flex items-start justify-between relative z-10 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/25">
                <Share2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  Compartir Viaje
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold uppercase">
                    Acompañantes
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Europa 2026: Lisboa + Crucero + Roma
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex gap-2 p-1.5 bg-slate-900/90 rounded-2xl mb-5 relative z-10 border border-slate-800">
            <button
              onClick={() => setActiveTab('whatsapp')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                activeTab === 'whatsapp'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageCircle className="w-4 h-4 text-emerald-300" />
              <span>WhatsApp</span>
            </button>
            <button
              onClick={() => setActiveTab('qr')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                activeTab === 'qr'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <QrCode className="w-4 h-4 text-blue-300" />
              <span>Escanear QR</span>
            </button>
            <button
              onClick={() => setActiveTab('link')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                activeTab === 'link'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Globe className="w-4 h-4 text-indigo-300" />
              <span>Enlace Web</span>
            </button>
          </div>

          {/* Tab 1: WhatsApp Share */}
          {activeTab === 'whatsapp' && (
            <div className="space-y-4 relative z-10">
              <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-emerald-300 mb-1">
                    Envía el enlace al grupo de WhatsApp del viaje
                  </p>
                  <p className="text-slate-300 leading-relaxed text-[11px]">
                    Cualquier acompañante que toque el enlace abrirá directamente la app en su celular con todos los vuelos, hoteles y el crucero listos.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="text-[11px] text-slate-400 font-medium">Mensaje para tus acompañantes:</div>
                <div className="p-3 rounded-xl bg-black/40 text-xs text-slate-300 border border-slate-800/80 font-mono leading-relaxed">
                  ✈️ Europa 2026: Lisboa + Crucero + Roma<br/>
                  🔗 <span className="text-blue-400">{appUrl}</span>
                </div>
              </div>

              <button
                onClick={handleWhatsAppShare}
                className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition-all active:scale-[0.99]"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Abrir y Compartir por WhatsApp</span>
              </button>
            </div>
          )}

          {/* Tab 2: QR Code */}
          {activeTab === 'qr' && (
            <div className="space-y-4 text-center relative z-10">
              <p className="text-xs text-slate-300">
                Apunta con la cámara de cualquier celular (iPhone o Android) para abrir la app al instante:
              </p>

              <div className="inline-block p-4 rounded-3xl bg-white shadow-2xl mx-auto border-4 border-emerald-500/40">
                <QRCodeSVG
                  value={appUrl}
                  size={200}
                  level="H"
                  includeMargin={true}
                />
              </div>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Sin necesidad de descargar nada de la App Store</span>
              </div>
            </div>
          )}

          {/* Tab 3: Link & Backup */}
          {activeTab === 'link' && (
            <div className="space-y-4 relative z-10">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Enlace directo para compartir:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={appUrl}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-blue-300 focus:outline-none"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shrink-0"
                  >
                    {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedLink ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800">
                <p className="text-xs text-slate-400 mb-2">
                  O descarga un archivo de copia de seguridad con todos los datos:
                </p>
                <button
                  onClick={handleDownloadBackup}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 border border-slate-700 transition-all"
                >
                  <Download className="w-4 h-4 text-blue-400" />
                  <span>Descargar Archivo de Respaldo (.json)</span>
                </button>
              </div>
            </div>
          )}

          {/* Footer Info */}
          <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Plane className="w-3.5 h-3.5 text-blue-400" />
              {tripData.flights.length} vuelos · {tripData.destinations.length} destinos
            </span>
            <button
              onClick={onClose}
              className="text-slate-300 hover:text-white font-medium underline text-xs"
            >
              Cerrar
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
