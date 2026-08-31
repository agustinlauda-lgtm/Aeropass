import React from 'react';
import { Wifi, Battery, Signal } from 'lucide-react';

interface MobileFrameWrapperProps {
  isMobileDeviceMode: boolean;
  onToggleMode: () => void;
  children: React.ReactNode;
}

export const MobileFrameWrapper: React.FC<MobileFrameWrapperProps> = ({
  isMobileDeviceMode,
  children,
}) => {
  if (!isMobileDeviceMode) {
    return (
      <div className="w-full min-h-screen flex flex-col items-center">
        {/* Mobile-first centered shell that scales smoothly on tablets/desktops */}
        <div className="w-full max-w-xl md:max-w-2xl mx-auto transition-all">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen py-4 px-2 sm:px-4 flex flex-col items-center justify-start bg-neutral-950/80">
      {/* Smartphone Chassis Simulation for Desktop testing */}
      <div className="relative w-full max-w-[420px] rounded-[48px] bg-neutral-900/90 p-3 shadow-[0_0_60px_rgba(0,0,0,0.8),0_0_25px_rgba(59,130,246,0.2)] border-[3px] border-neutral-700/80 my-2">
        {/* Hardware Notch */}
        <div className="absolute top-5 left-1/2 -translate-x-1/2 w-28 h-4 bg-black rounded-full z-40 flex items-center justify-between px-2.5">
          <div className="w-2 h-2 rounded-full bg-[#151515] border border-neutral-800" />
          <div className="w-1.5 h-1.5 rounded-full bg-blue-900/80" />
        </div>

        {/* Hardware Status Bar */}
        <div className="relative z-30 pt-1 px-6 pb-2 flex items-center justify-between text-[11px] font-mono-code font-bold text-slate-300 select-none">
          <span>9:41</span>
          <div className="flex items-center gap-1.5">
            <Signal className="w-3 h-3 text-slate-300" />
            <Wifi className="w-3 h-3 text-slate-300" />
            <Battery className="w-4 h-4 text-emerald-400" />
          </div>
        </div>

        {/* Inner Phone Screen */}
        <div className="w-full h-[760px] rounded-[36px] overflow-y-auto overflow-x-hidden bg-[#030308] text-slate-100 scrollbar-none relative pb-10 border border-white/5">
          {children}
        </div>

        {/* Home Indicator */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/30 rounded-full z-40 pointer-events-none" />
      </div>
    </div>
  );
};

