import React from 'react';
import { Home, Plane, Train, Hotel, MapPin, KeyRound, Database } from 'lucide-react';

export type MainTabType = 'home' | 'flights' | 'trains' | 'accommodations' | 'destinations' | 'wallet' | 'dataManager' | 'tools';

interface BottomNavBarProps {
  activeTab: MainTabType;
  onSelectTab: (tab: MainTabType) => void;
  unreadCount?: number;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const tabs = [
    { id: 'home' as MainTabType, label: 'Inicio', icon: Home },
    { id: 'flights' as MainTabType, label: 'Vuelos', icon: Plane },
    { id: 'trains' as MainTabType, label: 'Trenes', icon: Train },
    { id: 'accommodations' as MainTabType, label: 'Hoteles', icon: Hotel },
    { id: 'destinations' as MainTabType, label: 'Destinos', icon: MapPin },
    { id: 'wallet' as MainTabType, label: 'Billetera', icon: KeyRound },
    { id: 'dataManager' as MainTabType, label: 'Datos', icon: Database },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#030308]/90 backdrop-blur-2xl border-t border-white/10 px-1.5 py-1.5 safe-area-pb">
      <div className="max-w-xl mx-auto flex items-center justify-between gap-0.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-1 px-0.5 rounded-2xl transition-all relative min-h-[44px] justify-center ${
                isActive
                  ? 'text-indigo-400 font-bold'
                  : 'text-slate-400 hover:text-slate-200 font-medium'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition-all ${
                  isActive
                    ? 'bg-indigo-500/20 border border-indigo-400/40 text-indigo-400 scale-105 shadow-md shadow-indigo-500/15'
                    : 'bg-transparent text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </div>
              <span className="text-[9px] sm:text-[10.5px] tracking-tight font-mono-code whitespace-nowrap">
                {tab.label}
              </span>

              {isActive && (
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 absolute -bottom-0.5 shadow-sm shadow-indigo-400" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

