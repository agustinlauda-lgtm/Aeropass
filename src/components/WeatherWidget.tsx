import React, { useEffect, useState } from 'react';
import { CloudSun, Wind, Droplets, Sun, RefreshCw, Umbrella, Thermometer, Radio } from 'lucide-react';
import { Destination } from '../types/trip';
import { fetchLiveWeather, WeatherData } from '../services/weatherService';

interface WeatherWidgetProps {
  destination?: Destination;
  destinations?: Destination[];
  activeDestinationId?: string;
  onSelectDestinationId?: (id: string) => void;
  showSelector?: boolean;
  showForecast?: boolean;
  compact?: boolean;
  className?: string;
}

export const WeatherWidget: React.FC<WeatherWidgetProps> = ({
  destination,
  destinations = [],
  activeDestinationId,
  onSelectDestinationId,
  showSelector = false,
  showForecast = true,
  compact = false,
  className = '',
}) => {
  // Determine targeted destination
  const [internalSelectedId, setInternalSelectedId] = useState<string>(
    destination?.id || activeDestinationId || destinations[0]?.id || ''
  );

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  const currentDest =
    destination ||
    destinations.find((d) => d.id === (activeDestinationId || internalSelectedId)) ||
    destinations[0];

  const loadWeather = async (force: boolean = false) => {
    if (!currentDest) return;
    setLoading(true);
    try {
      const data = await fetchLiveWeather(
        currentDest.cityName,
        currentDest.lat,
        currentDest.lng,
        force
      );
      setWeather(data);
      setLastRefreshed(new Date());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeDestinationId) {
      setInternalSelectedId(activeDestinationId);
    }
  }, [activeDestinationId]);

  useEffect(() => {
    if (destination?.id) {
      setInternalSelectedId(destination.id);
    }
  }, [destination?.id]);

  useEffect(() => {
    loadWeather(false);
  }, [currentDest?.id, currentDest?.cityName, currentDest?.lat, currentDest?.lng]);

  if (!currentDest) return null;

  const handleManualRefresh = () => {
    loadWeather(true);
  };

  // Compact Mode (Ideal for inline banners / cards)
  if (compact) {
    return (
      <div
        className={`bg-white/5 backdrop-blur-xl rounded-2xl p-3 sm:p-3.5 border border-white/10 shadow-sm relative overflow-hidden ${className}`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/30">
              <CloudSun className="w-3.5 h-3.5" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono-code font-bold uppercase tracking-wider text-slate-300">
                Clima en Tiempo Real
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-mono-code text-slate-400 uppercase hidden xs:inline">
              {currentDest.cityName}
            </span>
            <button
              onClick={handleManualRefresh}
              className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-all border border-white/10"
              title="Actualizar datos meteorológicos"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            </button>
          </div>
        </div>

        {loading && !weather ? (
          <div className="py-2 text-center text-xs text-slate-400 animate-pulse">
            Consultando satélite...
          </div>
        ) : weather ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="text-2xl sm:text-3xl font-black text-white font-mono-code">
                {weather.temperature}°C
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-200 flex items-center gap-1">
                  <span>{weather.conditionText}</span>
                </div>
                <div className="text-[10px] text-slate-400 font-mono-code">
                  Sensación: {weather.apparentTemp}°C • Humedad: {weather.humidity}%
                </div>
              </div>
            </div>

            <div className="text-right flex items-center gap-2">
              <div className="text-2xl drop-shadow">{weather.forecast[0]?.icon || '☀️'}</div>
              <div className="text-[10px] font-mono-code text-slate-300 hidden sm:block">
                <span className="text-emerald-400 font-bold block">💨 {weather.windSpeed} km/h</span>
                <span className="text-amber-400">UV {weather.uvIndex}</span>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  // Full Rich Weather Display
  return (
    <div
      className={`bg-white/5 backdrop-blur-2xl rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-white/10 shadow-xl relative overflow-hidden ${className}`}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 mb-3.5 border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/30">
            <CloudSun className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-white">
                Clima en Tiempo Real
              </span>
              <span className="px-1.5 py-0.2 rounded text-[8px] font-mono-code font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
                EN VIVO
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono-code">
              {currentDest.cityName}, {currentDest.countryName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {showSelector && destinations.length > 1 && (
            <select
              value={activeDestinationId || internalSelectedId}
              onChange={(e) => {
                const newId = e.target.value;
                setInternalSelectedId(newId);
                if (onSelectDestinationId) onSelectDestinationId(newId);
              }}
              className="bg-black/40 text-slate-200 text-xs px-2.5 py-1 rounded-xl border border-white/15 focus:outline-none focus:border-amber-400 backdrop-blur-md"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id} className="bg-[#0c0d14] text-white">
                  {d.countryFlag} {d.cityName}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={handleManualRefresh}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-amber-600/30 text-slate-300 hover:text-white transition-all border border-white/15 backdrop-blur-md flex items-center gap-1 text-[11px] font-mono-code"
            title="Actualizar pronóstico meteorológico satelital"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-400' : 'text-slate-300'}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </div>

      {loading && !weather ? (
        <div className="py-6 text-center text-xs text-slate-400 animate-pulse flex flex-col items-center justify-center gap-2">
          <div className="w-6 h-6 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
          <span>Consultando pronóstico satelital en tiempo real para {currentDest.cityName}...</span>
        </div>
      ) : weather ? (
        <div className="space-y-3.5">
          {/* Main Temperature & Primary Condition */}
          <div className="flex items-center justify-between bg-black/30 p-3.5 rounded-2xl border border-white/5">
            <div className="flex items-center gap-3.5">
              <div className="text-4xl sm:text-5xl font-black text-white font-mono-code tracking-tight">
                {weather.temperature}°C
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                  <span>{weather.conditionText}</span>
                </div>
                <div className="text-[11px] text-slate-300 font-medium mt-0.5 flex items-center gap-1.5">
                  <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                  <span>Sensación térmica: <strong className="text-white">{weather.apparentTemp}°C</strong></span>
                </div>
              </div>
            </div>

            <div className="text-right">
              <span className="text-3xl sm:text-4xl drop-shadow-md">{weather.forecast[0]?.icon || '☀️'}</span>
              <span className="text-[10px] font-mono-code text-slate-400 block mt-1">
                {weather.forecast[0]?.maxTemp}° / {weather.forecast[0]?.minTemp}°
              </span>
            </div>
          </div>

          {/* Detailed Metric Pills */}
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="bg-black/30 backdrop-blur-md p-2 rounded-xl border border-white/5 flex flex-col items-center">
              <span className="text-[9px] font-mono-code text-slate-400 uppercase flex items-center gap-1">
                <Droplets className="w-3 h-3 text-blue-400" /> Humedad
              </span>
              <span className="font-bold text-white font-mono-code mt-0.5">{weather.humidity}%</span>
            </div>

            <div className="bg-black/30 backdrop-blur-md p-2 rounded-xl border border-white/5 flex flex-col items-center">
              <span className="text-[9px] font-mono-code text-slate-400 uppercase flex items-center gap-1">
                <Wind className="w-3 h-3 text-teal-400" /> Viento
              </span>
              <span className="font-bold text-white font-mono-code mt-0.5">{weather.windSpeed} <span className="text-[9px] font-normal text-slate-400">km/h</span></span>
            </div>

            <div className="bg-black/30 backdrop-blur-md p-2 rounded-xl border border-white/5 flex flex-col items-center">
              <span className="text-[9px] font-mono-code text-slate-400 uppercase flex items-center gap-1">
                <Sun className="w-3 h-3 text-amber-400" /> Índice UV
              </span>
              <span className="font-bold text-white font-mono-code mt-0.5">{weather.uvIndex} <span className="text-[9px] font-normal text-slate-400">/ 10</span></span>
            </div>

            <div className="bg-black/30 backdrop-blur-md p-2 rounded-xl border border-white/5 flex flex-col items-center">
              <span className="text-[9px] font-mono-code text-slate-400 uppercase flex items-center gap-1">
                <Umbrella className="w-3 h-3 text-sky-400" /> Lluvia
              </span>
              <span className="font-bold text-white font-mono-code mt-0.5">{weather.precipitationProb}%</span>
            </div>
          </div>

          {/* 4-Day Forecast Row */}
          {showForecast && weather.forecast && weather.forecast.length > 0 && (
            <div className="pt-1">
              <span className="text-[10px] font-mono-code text-slate-400 uppercase tracking-wider block mb-1.5">
                Pronóstico próximos días
              </span>
              <div className="grid grid-cols-4 gap-2">
                {weather.forecast.map((f, idx) => (
                  <div
                    key={idx}
                    className="bg-black/30 p-2 rounded-xl border border-white/5 text-center flex flex-col items-center justify-between"
                  >
                    <span className="text-[10px] font-mono-code text-slate-300 font-bold">{f.day}</span>
                    <span className="text-lg my-0.5">{f.icon}</span>
                    <span className="text-[10px] font-mono-code font-bold text-white">
                      {f.maxTemp}° <span className="text-slate-400 font-normal">/ {f.minTemp}°</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
