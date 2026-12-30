import React from 'react';

interface OfficialLogoStripProps {
  compact?: boolean;
  className?: string;
}

/**
 * Strip 3 Logo Resmi Berurutan:
 * 1. Pemerintah Kabupaten Lampung Selatan
 * 2. City Branding Lampung Selatan
 * 3. Dinas Perhubungan Lampung Selatan
 */
export const OfficialLogoStrip: React.FC<OfficialLogoStripProps> = ({
  compact = false,
  className = '',
}) => {
  const hPemkab = compact ? 'h-8 sm:h-9' : 'h-10 sm:h-12';
  const hCity = compact ? 'h-8 sm:h-9' : 'h-10 sm:h-12';
  const hDishub = compact ? 'h-9 sm:h-11' : 'h-12 sm:h-14';

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-4 sm:gap-7 ${className}`}
      aria-label="Logo Resmi Pemerintah Kabupaten Lampung Selatan, City Branding Lampung Selatan, dan Dinas Perhubungan"
    >
      <img
        src="/logo-pemkab-lamsel-full.png"
        alt="Pemerintah Kabupaten Lampung Selatan"
        className={`${hPemkab} w-auto object-contain select-none`}
      />
      <span className="hidden sm:inline-block h-6 w-px bg-slate-200" aria-hidden="true" />
      <img
        src="/logo-city-branding-lamsel.png"
        alt="City Branding Lampung Selatan"
        className={`${hCity} w-auto object-contain select-none`}
      />
      <span className="hidden sm:inline-block h-6 w-px bg-slate-200" aria-hidden="true" />
      <img
        src="/logo-dishub-lamsel-full.png"
        alt="Dinas Perhubungan Lampung Selatan"
        className={`${hDishub} w-auto object-contain select-none`}
      />
    </div>
  );
};
