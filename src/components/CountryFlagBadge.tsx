import React, { useState } from 'react';
import { resolveCountryFlagList, CountryFlagInfo } from '../utils/countryFlags';

interface CountryFlagBadgeProps {
  country: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showCountryName?: boolean;
  countryNameText?: string;
  className?: string;
}

const SingleFlagItem: React.FC<{
  flag: CountryFlagInfo;
  imgClass: string;
}> = ({ flag, imgClass }) => {
  const [imageError, setImageError] = useState(false);

  return (
    <div
      className={`relative overflow-hidden shrink-0 border border-white/30 shadow-xs bg-slate-800/80 flex items-center justify-center ${imgClass}`}
      style={{
        borderTopRightRadius: '5px',
        borderBottomLeftRadius: '5px',
        borderTopLeftRadius: '1px',
        borderBottomRightRadius: '1px',
      }}
      title={`Bandera de ${flag.name || flag.code.toUpperCase()}`}
    >
      {!imageError ? (
        <img
          src={flag.flagUrl}
          alt={`Bandera de ${flag.name || flag.code}`}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className="text-[10px] leading-none select-none">
          {flag.emoji}
        </span>
      )}
    </div>
  );
};

export const CountryFlagBadge: React.FC<CountryFlagBadgeProps> = ({
  country,
  size = 'sm',
  showCountryName = false,
  countryNameText,
  className = '',
}) => {
  const flagsList = resolveCountryFlagList(country);

  // Dimensions based on size
  const sizeClasses = {
    xs: { img: 'w-4 h-2.5', text: 'text-[10px]' },
    sm: { img: 'w-5.5 h-3.5', text: 'text-[11px]' },
    md: { img: 'w-7 h-4.5', text: 'text-xs' },
    lg: { img: 'w-9 h-6', text: 'text-sm' },
  }[size];

  const isMultiCountry = flagsList.length > 1;

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      {/* Flags row with custom asymmetric corners: bottom-left & top-right slightly curved */}
      <div className="flex items-center gap-1 shrink-0">
        {flagsList.map((flag, idx) => (
          <SingleFlagItem
            key={`${flag.code}-${idx}`}
            flag={flag}
            imgClass={sizeClasses.img}
          />
        ))}
      </div>

      {showCountryName && !isMultiCountry && (
        <span className={`font-mono-code font-bold uppercase tracking-wider text-slate-300 ${sizeClasses.text}`}>
          {countryNameText || country}
        </span>
      )}
    </div>
  );
};

