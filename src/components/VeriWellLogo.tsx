import React from 'react';

interface VeriWellLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showBadge?: boolean;
  badgeText?: string;
  subtitle?: string;
  className?: string;
}

export const VeriWellLogo: React.FC<VeriWellLogoProps> = ({
  size = 'md',
  showText = true,
  showBadge = true,
  badgeText = 'Hybrid AI',
  subtitle = 'Clinical Truth · On-Device Privacy',
  className = '',
}) => {
  const sizeMap = {
    sm: { box: 'w-8 h-8', svg: 'w-8 h-8', text: 'text-lg', sub: 'text-[9px]', badge: 'text-[9px] px-1.5 py-0.2' },
    md: { box: 'w-9 h-9', svg: 'w-9 h-9', text: 'text-xl sm:text-2xl', sub: 'text-[10px]', badge: 'text-[10px] px-2 py-0.5' },
    lg: { box: 'w-12 h-12', svg: 'w-12 h-12', text: 'text-2xl sm:text-3xl', sub: 'text-xs', badge: 'text-xs px-2.5 py-0.5' },
    xl: { box: 'w-16 h-16', svg: 'w-16 h-16', text: 'text-3xl sm:text-4xl', sub: 'text-sm', badge: 'text-xs px-3 py-1' },
  };

  const dim = sizeMap[size];

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Precision Vector Emblem in Midnight Plum + Lime & Magenta */}
      <div className={`${dim.box} rounded-xl bg-plum-950 border border-plum-800 flex items-center justify-center p-1 shadow-sm flex-shrink-0 relative overflow-hidden group transition-transform group-hover:scale-105`}>
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          <rect
            x="4"
            y="4"
            width="40"
            height="40"
            rx="9"
            fill="#2A1142"
            stroke="#A3E635"
            strokeWidth="1.2"
            strokeOpacity="0.45"
          />

          <path
            d="M9 25h4l3.5-7 6.5 19 6-18 8 10"
            stroke="url(#veriwellGrad)"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <circle
            cx="37"
            cy="19"
            r="3"
            fill="#D946EF"
            stroke="#1D0A30"
            strokeWidth="1"
          />

          <defs>
            <linearGradient id="veriwellGrad" x1="9" y1="25" x2="37" y2="19" gradientUnits="userSpaceOnUse">
              <stop stopColor="#A3E635" />
              <stop offset="1" stopColor="#14E6A8" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="leading-tight">
          <div className="flex items-center gap-2">
            <span className={`font-display font-bold tracking-tight text-plum-950 ${dim.text}`}>
              VeriWell
            </span>
            {showBadge && (
              <span className={`inline-flex items-center rounded-full bg-lime-100 text-plum-950 border border-lime-300 font-semibold tracking-wider ${dim.badge}`}>
                {badgeText}
              </span>
            )}
          </div>
          {subtitle && (
            <p className={`text-plum-600 font-medium tracking-tight ${dim.sub}`}>
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
