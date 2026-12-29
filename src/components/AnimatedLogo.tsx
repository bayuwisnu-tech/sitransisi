import React from 'react';

interface AnimatedLogoProps {
  size?: 'lg' | 'md';
  showText?: boolean;
}

export const AnimatedLogo: React.FC<AnimatedLogoProps> = ({
  size = 'lg',
  showText = true,
}) => {
  const isLg = size === 'lg';

  return (
    <div className="flex flex-col items-center select-none">
      {/* Animated Emblem Showcase */}
      <div
        className={`relative flex items-center justify-center ${
          isLg ? 'w-56 h-52 sm:w-64 sm:h-56' : 'w-40 h-36'
        }`}
      >
        {/* Soft pulsing brand aura */}
        <div
          className="animate-sitransisi-pulse-ring absolute inset-4 rounded-full blur-2xl pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(79,182,248,0.28) 0%, rgba(83,211,209,0.16) 55%, rgba(246,183,68,0.08) 100%)',
          }}
        />

        {/* Subtle animated orbital rings */}
        <div className="absolute inset-2 rounded-[2.2rem] border border-[#4FB6F8]/20 animate-sitransisi-pulse-ring pointer-events-none" />

        {/* Flowing speed chevrons (left & right accent matching logo arrows) */}
        <div className="hidden sm:flex items-center gap-0.5 absolute left-1 top-1/2 -translate-y-1/2 pointer-events-none">
          <span className="animate-sitransisi-chevron-1 text-[#0B2A4A] font-black text-base leading-none">
            ›
          </span>
          <span className="animate-sitransisi-chevron-2 text-[#F6B744] font-black text-base leading-none">
            ›
          </span>
          <span className="animate-sitransisi-chevron-3 text-[#4FB6F8] font-black text-base leading-none">
            ›
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-0.5 absolute right-1 top-[44%] -translate-y-1/2 pointer-events-none">
          <span className="animate-sitransisi-chevron-1 text-[#4FB6F8] font-black text-base leading-none">
            ›
          </span>
          <span className="animate-sitransisi-chevron-2 text-[#F6B744] font-black text-base leading-none">
            ›
          </span>
          <span className="animate-sitransisi-chevron-3 text-[#0B2A4A] font-black text-base leading-none">
            ›
          </span>
        </div>

        {/* Floating Main Emblem with Light-Sweep Shimmer */}
        <div className="animate-sitransisi-float relative z-10 overflow-hidden rounded-3xl p-2">
          <img
            src="/logo-sitransisi-mark.png"
            alt="Logo Animasi SI-JALAN"
            className={`${
              isLg ? 'w-44 h-44 sm:w-52 sm:h-52' : 'w-32 h-32'
            } object-contain drop-shadow-[0_14px_24px_rgba(11,42,74,0.16)]`}
          />
          {/* Glossy diagonal shimmer sweep */}
          <div
            className="animate-sitransisi-shimmer pointer-events-none absolute inset-y-0 -left-1/3 w-1/3"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.68) 50%, transparent 100%)',
            }}
          />
        </div>
      </div>

      {/* Crisp Brand Wordmark + Animated Flow Bar */}
      {showText && (
        <div className="mt-1 text-center">
          <div
            className={`font-extrabold tracking-[0.04em] text-[#0B2A4A] leading-none ${
              isLg ? 'text-3xl sm:text-[2.35rem]' : 'text-2xl'
            }`}
          >
            SI-JALAN
          </div>
          <div
            className={`font-bold text-[#0B2A4A]/85 mt-1.5 ${
              isLg ? 'text-xs sm:text-sm' : 'text-[11px]'
            }`}
          >
            Sistem Informasi Pertanggungjawaban &amp; Pelaporan
          </div>
          {/* Animated road/gradient accent line */}
          <div
            className="animate-sitransisi-dash mx-auto mt-3 h-1 w-36 rounded-full"
            style={{
              backgroundImage:
                'linear-gradient(90deg, #0B2A4A 0%, #4FB6F8 35%, #F6B744 65%, #53D3D1 85%, #0B2A4A 100%)',
            }}
          />
        </div>
      )}
    </div>
  );
};
