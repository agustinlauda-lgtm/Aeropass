import React, { useState } from 'react';
import { Coins, ArrowRightLeft, Calculator, Sparkles } from 'lucide-react';
import { CurrencyRate } from '../types/trip';

const CURRENCIES: CurrencyRate[] = [
  { code: 'EUR', name: 'Euro', symbol: '€', rateAgainstEUR: 1.0, flag: '🇪🇺' },
  { code: 'USD', name: 'Dólar Estadounidense', symbol: '$', rateAgainstEUR: 1.08, flag: '🇺🇸' },
  { code: 'BRL', name: 'Real Brasileño', symbol: 'R$', rateAgainstEUR: 5.92, flag: '🇧🇷' },
  { code: 'ARS', name: 'Peso Argentino (Blue/Oficial)', symbol: '$', rateAgainstEUR: 1380.0, flag: '🇦🇷' },
  { code: 'GBP', name: 'Libra Esterlina', symbol: '£', rateAgainstEUR: 0.85, flag: '🇬🇧' },
  { code: 'JPY', name: 'Yen Japonés', symbol: '¥', rateAgainstEUR: 168.5, flag: '🇯🇵' },
];

export const CurrencyConverterWidget: React.FC = () => {
  const [amount, setAmount] = useState<string>('50');
  const [fromCode, setFromCode] = useState<string>('EUR');
  const [toCode, setToCode] = useState<string>('ARS');

  const fromCurr = CURRENCIES.find((c) => c.code === fromCode) || CURRENCIES[0];
  const toCurr = CURRENCIES.find((c) => c.code === toCode) || CURRENCIES[3];

  const numericAmount = parseFloat(amount) || 0;
  // Convert from origin to EUR, then EUR to destination
  const amountInEUR = numericAmount / fromCurr.rateAgainstEUR;
  const convertedAmount = amountInEUR * toCurr.rateAgainstEUR;

  const handleSwap = () => {
    setFromCode(toCode);
    setToCode(fromCode);
  };

  const QUICK_PRESETS = [
    { label: 'Espresso', costEUR: 1.5 },
    { label: 'Pizza / Almuerzo', costEUR: 14 },
    { label: 'Cena Restaurante', costEUR: 35 },
    { label: 'Entrada Museo', costEUR: 22 },
  ];

  return (
    <div className="w-full glass rounded-3xl p-5 border border-white/10 shadow-xl">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Coins className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-slate-300">
            Conversor Rápido de Moneda
          </span>
        </div>
        <span className="text-[10px] font-mono-code text-emerald-400 bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-400/30 backdrop-blur-md">
          Modo Offline Activo
        </span>
      </div>

      {/* Input / Converter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        {/* From Amount & Currency */}
        <div className="sm:col-span-5 bg-white/5 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
          <label className="text-[10px] font-mono-code text-slate-400 block uppercase mb-1">
            Monto a Convertir
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-transparent text-lg font-bold text-white font-mono-code focus:outline-none"
              placeholder="0.00"
            />
            <select
              value={fromCode}
              onChange={(e) => setFromCode(e.target.value)}
              className="bg-white/10 text-xs text-slate-200 font-bold px-2 py-1.5 rounded-xl border border-white/15 backdrop-blur-md"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-[#0c0d14] text-white">
                  {c.flag} {c.code}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Swap Button */}
        <div className="sm:col-span-2 flex justify-center">
          <button
            onClick={handleSwap}
            className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-all border border-white/15 shadow-md backdrop-blur-md"
            title="Intercambiar divisas"
          >
            <ArrowRightLeft className="w-4 h-4" />
          </button>
        </div>

        {/* To Converted Amount */}
        <div className="sm:col-span-5 bg-white/5 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
          <div className="flex items-center justify-between mb-1">
            <label className="text-[10px] font-mono-code text-slate-400 uppercase">
              Resultado Estimado
            </label>
            <select
              value={toCode}
              onChange={(e) => setToCode(e.target.value)}
              className="bg-white/10 text-xs text-slate-200 font-bold px-2 py-1 rounded-xl border border-white/15 backdrop-blur-md"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-[#0c0d14] text-white">
                  {c.flag} {c.code}
                </option>
              ))}
            </select>
          </div>
          <div className="text-lg font-extrabold text-emerald-400 font-mono-code truncate">
            {toCurr.symbol}{' '}
            {convertedAmount.toLocaleString('es-ES', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        </div>
      </div>

      {/* Quick Presets row */}
      <div className="mt-4 pt-3 border-t border-white/10">
        <span className="text-[10px] font-mono-code text-slate-400 block mb-2 uppercase">
          Precios de Referencia Típicos en Europa (€ EUR):
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {QUICK_PRESETS.map((p, idx) => (
            <button
              key={idx}
              onClick={() => {
                setFromCode('EUR');
                setAmount(p.costEUR.toString());
              }}
              className="bg-white/5 hover:bg-white/15 p-2.5 rounded-2xl border border-white/10 text-left transition-all backdrop-blur-md"
            >
              <div className="text-[11px] font-medium text-slate-300 truncate">{p.label}</div>
              <div className="text-xs font-bold text-emerald-400 font-mono-code">€ {p.costEUR}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
