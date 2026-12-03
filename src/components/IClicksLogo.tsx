import React from 'react';

export const DEFAULT_LOGO_IMAGE = '/assets/aistudio/WhatsApp_Image_2026-11-28_at_4.14.50_PM_6b28f81b.jpeg';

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
  className = '',
  onClick,
  customLogoUrl,
}) => {
  const heightMap = {
    sm: 'h-9',
    md: 'h-12',
    lg: 'h-16',
    xl: 'h-24',
  };

  const currentHeight = heightMap[size];
  const resolvedLogo = customLogoUrl && customLogoUrl.trim() !== '' ? customLogoUrl : DEFAULT_LOGO_IMAGE;

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center select-none group transition-transform duration-300 hover:scale-[1.02] ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="flex flex-col leading-none">
        <span className="inline-flex items-center overflow-hidden rounded-lg">
          <img
            src={resolvedLogo}
            alt="iCLICKS"
            className={`${currentHeight} w-auto object-contain max-w-[260px] mix-blend-screen scale-[1.2] select-none`}
          />
        </span>
      </div>
    </div>
  );
};

// Background Watermark Component using the brand logo across the entire website
export const WatermarkBackground: React.FC<{ opacity?: number; logoUrl?: string }> = ({
  opacity = 0.085,
  logoUrl,
}) => {
  const resolvedLogo = logoUrl && logoUrl.trim() !== '' ? logoUrl : DEFAULT_LOGO_IMAGE;

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-0 overflow-hidden flex items-center justify-center">
      <div
        className="absolute top-1/2 left-1/2 flex flex-col items-center justify-center will-change-transform"
        style={{
          opacity,
          transform:
            'translate(-50%, calc(-50% + var(--glass-scroll-slow, 0px))) rotate(-6deg) scale(calc(1 + var(--glass-scroll-scale, 0)))',
        }}
      >
        <img
          src={resolvedLogo}
          alt=""
          aria-hidden="true"
          className="w-[74vw] max-w-[920px] min-w-[300px] h-auto object-contain mix-blend-screen select-none pointer-events-none"
        />
      </div>
    </div>
  );
};
