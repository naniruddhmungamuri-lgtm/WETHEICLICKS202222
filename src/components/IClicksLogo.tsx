import React from 'react';

interface IClicksLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSubtext?: boolean;
  className?: string;
  onClick?: () => void;
  customLogoUrl?: string;
  theme?: 'light' | 'dark';
}

export const IClicksLogo: React.FC<IClicksLogoProps> = ({
  size = 'md',
  showSubtext = true,
  className = '',
  onClick,
  customLogoUrl,
  theme = 'light',
}) => {
  const heightMap = {
    sm: 'h-8',
    md: 'h-11',
    lg: 'h-16',
    xl: 'h-24',
  };

  const currentHeight = heightMap[size];
  const taglineFill = theme === 'dark' ? '#FFFFFF' : '#1B1512';

  if (customLogoUrl && customLogoUrl.trim() !== '') {
    return (
      <div
        onClick={onClick}
        className={`inline-flex items-center select-none group transition-transform duration-300 hover:scale-[1.02] ${
          onClick ? 'cursor-pointer' : ''
        } ${className}`}
      >
        <img
          src={customLogoUrl}
          alt="ICLICKS Logo"
          className={`${currentHeight} w-auto object-contain max-w-[280px] drop-shadow-[0_2px_12px_rgba(0,203,254,0.3)]`}
        />
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center gap-2.5 select-none group transition-transform duration-300 hover:scale-[1.02] ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="flex flex-col leading-none">
        <span
          className={`font-heading font-black tracking-[0.18em] ${
            size === 'xl'
              ? 'text-3xl sm:text-4xl'
              : size === 'lg'
              ? 'text-2xl sm:text-3xl'
              : size === 'sm'
              ? 'text-base'
              : 'text-xl'
          } ${theme === 'dark' ? 'text-white' : 'text-[#1B1512]'}`}
        >
          i<span className="text-[#00cbfe]">CLICKS</span>
        </span>
        {showSubtext && (
          <span
            className="text-[8px] font-mono uppercase tracking-[0.28em] mt-0.5 opacity-75"
            style={{ color: taglineFill }}
          >
            CAPTURE · CORRECT · CREATE
          </span>
        )}
      </div>
    </div>
  );
};

// Subtle Background Watermark Component applied across the entire website
export const WatermarkBackground: React.FC<{ opacity?: number }> = ({ opacity = 0.035 }) => {
  return (
    <div className="fixed inset-0 pointer-events-none select-none z-0 overflow-hidden flex items-center justify-center">
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transform -rotate-6 flex flex-col items-center"
        style={{ opacity }}
      >
        <span className="font-heading font-black text-[14vw] tracking-[0.2em] text-white whitespace-nowrap">
          iCLICKS
        </span>
      </div>
    </div>
  );
};
