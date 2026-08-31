import React from 'react';
import {
  Plane,
  WifiOff,
  Wifi,
  Download,
  Upload,
  RotateCcw,
  Smartphone,
  Monitor,
  Cpu,
  Database,
  Cloud,
  RefreshCw,
  Mail,
  Bell,
  Share2,
} from 'lucide-react';

interface NavigationHeaderProps {
  isOfflineMode: boolean;
  onToggleOffline: () => void;
  isMobileDeviceMode: boolean;
  onToggleMobileMode: () => void;
  onOpenArchitectureGuide: () => void;
  onExportBackup: () => void;
  onImportBackup: () => void;
  onResetData: () => void;
  onOpenDataManager?: () => void;
  onOpenEmailReminders?: () => void;
  onOpenShareTrip?: () => void;
  onGoHome?: () => void;
  nextFlightCountdown?: string;
  cloudSyncStatus?: 'connected' | 'syncing' | 'offline' | 'saved';
  onForceCloudPush?: () => void;
}

export const NavigationHeader: React.FC<NavigationHeaderProps> = ({
  isOfflineMode,
  onToggleOffline,
  isMobileDeviceMode,
  onToggleMobileMode,
  onOpenArchitectureGuide,
  onExportBackup,
  onImportBackup,
  onResetData,
  onOpenDataManager,
  onOpenEmailReminders,
  onOpenShareTrip,
  onGoHome,
  nextFlightCountdown = 'Salida en 4h 12m (GRU)',
  cloudSyncStatus = 'connected',
  onForceCloudPush,
}) => {
  return (
    <header className="w-full border-b border-white/10 bg-[#030308]/80 backdrop-blur-2xl sticky top-0 z-40 px-3 sm:px-4 py-2.5">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
        {/* Brand button - returns to Home */}
        <button
          onClick={onGoHome}
          type="button"
          className="flex items-center gap-2.5 min-w-0 text-left group p-1 -ml-1 rounded-2xl hover:bg-white/5 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          title="Ir a la pantalla de Inicio (Aeropass)"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/25 border border-white/20 shrink-0 group-hover:scale-105 group-hover:shadow-blue-500/40 transition-transform">
            <Plane className="w-4 h-4 -rotate-45" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm sm:text-base font-extrabold tracking-wider text-white font-display group-hover:text-blue-200 transition-colors">
                AEROPASS
              </span>
              <span className="text-[9px] font-mono-code text-blue-400 font-bold px-1.5 py-0.5 rounded-md bg-blue-500/15 border border-blue-400/30">
                PRO
              </span>
            </div>
            <p className="text-[9px] font-mono-code text-slate-400 truncate hidden xs:block group-hover:text-slate-300 transition-colors">
              Gestor Móvil de Viaje
            </p>
          </div>
        </button>

        {/* Global Action Toolbar */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Cloud Sync Status Indicator */}
          <button
            onClick={onForceCloudPush}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-mono-code flex items-center gap-1.5 transition-all border backdrop-blur-md ${
              cloudSyncStatus === 'syncing'
                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40 animate-pulse'
                : cloudSyncStatus === 'offline' || isOfflineMode
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
            }`}
            title="Sincronización en la nube: Tus ediciones se transmiten en vivo a todos los dispositivos con el enlace"
          >
            {cloudSyncStatus === 'syncing' ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
            ) : cloudSyncStatus === 'offline' || isOfflineMode ? (
              <Cloud className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            )}
            <span className="hidden md:inline">
              {cloudSyncStatus === 'syncing'
                ? 'Sincronizando'
                : isOfflineMode || cloudSyncStatus === 'offline'
                ? 'Local/Offline'
                : 'En Vivo'}
            </span>
          </button>

          {/* Share Trip Button (Always Visible & Prominent) */}
          {onOpenShareTrip && (
            <button
              onClick={onOpenShareTrip}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/30 active:scale-95 border border-emerald-400/40"
              title="Compartir itinerario por WhatsApp, código QR o enlace web para que tus acompañantes lo vean en su celular"
            >
              <Share2 className="w-3.5 h-3.5 text-white" />
              <span>Compartir</span>
            </button>
          )}

          {/* Quick Data Manager Button */}
          {onOpenDataManager && (
            <button
              onClick={onOpenDataManager}
              className="px-2.5 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-400/30 text-xs font-semibold flex items-center gap-1 transition-all backdrop-blur-md"
              title="Ir al Centro de Carga y Gestión de Datos"
            >
              <Database className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Gestor</span>
            </button>
          )}

          {/* Email 24h Reminders Button */}
          {onOpenEmailReminders && (
            <button
              onClick={onOpenEmailReminders}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-400/30 text-xs font-semibold flex items-center gap-1.5 transition-all backdrop-blur-md"
              title="Recordatorios automáticos 24h por Gmail a agustinlauda@gmail.com, laura-leis@hotmail.com y flopyhansen2000@gmail.com"
            >
              <Mail className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Avisos 24h</span>
            </button>
          )}

          {/* Offline Status Toggle */}
          <button
            onClick={onToggleOffline}
            className={`px-2 py-1.5 rounded-xl text-xs font-mono-code flex items-center gap-1.5 transition-all border backdrop-blur-md ${
              isOfflineMode
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-white/5 text-slate-300 hover:text-white border-white/10'
            }`}
            title="Alternar simulación de conexión sin red"
          >
            {isOfflineMode ? (
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>

          {/* Mobile Preview Frame Toggle (for desktop testers) */}
          <button
            onClick={onToggleMobileMode}
            className={`p-2 rounded-xl text-xs border transition-all flex items-center backdrop-blur-md ${
              isMobileDeviceMode
                ? 'bg-blue-600 text-white border-blue-400/50 shadow-sm'
                : 'bg-white/5 text-slate-300 hover:text-white border-white/10'
            }`}
            title={isMobileDeviceMode ? 'Vista Móvil Nativa' : 'Simular Teléfono'}
          >
            {isMobileDeviceMode ? (
              <Smartphone className="w-3.5 h-3.5 text-white" />
            ) : (
              <Monitor className="w-3.5 h-3.5 text-slate-300" />
            )}
          </button>

          {/* Export JSON */}
          <button
            onClick={onExportBackup}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-all backdrop-blur-md"
            title="Exportar respaldo JSON"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          {/* Architecture Guide */}
          <button
            onClick={onOpenArchitectureGuide}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-all backdrop-blur-md"
            title="Guía de Arquitectura Móvil Flutter / React Native"
          >
            <Cpu className="w-3.5 h-3.5 text-blue-400" />
          </button>
        </div>
      </div>
    </header>
  );
};


