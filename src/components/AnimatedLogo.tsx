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

      {/* Crisp Brand Wordmark */}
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

/**
 * Animasi Jalan Raya & Kendaraan Dishub Full-Width (Ujung Kiri ke Ujung Kanan Layar)
 * Tanpa frame kartu, menyatu mulus dengan latar belakang putih halaman.
 */
export const SiJalanRoadBanner: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`w-full overflow-hidden select-none pointer-events-none bg-white leading-none ${className}`}
      aria-label="Animasi Kendaraan Jalan Terus SI-JALAN"
    >
      <svg
        viewBox="0 0 1440 132"
        preserveAspectRatio="xMidYMax slice"
        className="w-full h-28 sm:h-32 md:h-36 block"
      >
        <defs>
          {/* Seamless top-to-bottom fade from pure white (#FFFFFF) so zero visible card edge */}
          <linearGradient id="sijalan-white-sky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="32%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="78%" stopColor="#EEF7FF" stopOpacity="1" />
            <stop offset="100%" stopColor="#E1F3EE" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="sijalan-asphalt-wide" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>

        {/* Seamless White-to-Mist Backdrop */}
        <rect x="0" y="0" width="1440" height="94" fill="url(#sijalan-white-sky)" />

        {/* Subtle Warm Sun */}
        <circle cx="1295" cy="30" r="17" fill="#FEF3C7" opacity="0.85" />
        <circle cx="1295" cy="30" r="11" fill="#FCD34D" opacity="0.9" />

        {/* Soft Drifting Pastel Clouds (Seamless 480px repeat) */}
        <g className="animate-sijalan-clouds" opacity="0.9">
          {[0, 480, 960, 1440].map((offset) => (
            <g key={offset} transform={`translate(${offset}, 0)`} fill="#E6F2FC">
              <ellipse cx="95" cy="34" rx="26" ry="8" />
              <circle cx="86" cy="29" r="9.5" />
              <circle cx="104" cy="30" r="8" />

              <ellipse cx="295" cy="26" rx="30" ry="9" />
              <circle cx="284" cy="21" r="10.5" />
              <circle cx="305" cy="22" r="8.5" />

              <ellipse cx="425" cy="38" rx="22" ry="7" />
              <circle cx="418" cy="34" r="8" />
              <circle cx="432" cy="35" r="6.5" />
            </g>
          ))}
        </g>

        {/* Soft Distant Lampung Selatan Hills spanning full 1440px width */}
        <path
          d="M0 86 Q110 44 240 74 Q370 36 520 76 Q680 42 840 74 Q1010 38 1180 76 Q1310 48 1440 74 L1440 94 L0 94 Z"
          fill="#BDE9D6"
          opacity="0.62"
        />
        <path
          d="M0 90 Q140 62 290 82 Q460 56 640 84 Q820 58 1000 84 Q1210 60 1440 82 L1440 94 L0 94 Z"
          fill="#8CE3C1"
          opacity="0.48"
        />

        {/* Roadside Trees, Signposts & Traffic Lights across full width */}
        <g>
          {[68, 285, 575, 865, 1175, 1375].map((tx, idx) => (
            <g key={tx} transform={`translate(${tx}, ${idx % 2 === 0 ? 68 : 71})`}>
              <rect x="-2" y="4" width="4" height="17" rx="1.5" fill="#92400E" opacity="0.85" />
              <circle cx="0" cy="-1" r={idx % 2 === 0 ? 9.5 : 8} fill="#10B981" />
              <circle cx="-4" cy="2" r="6" fill="#059669" />
            </g>
          ))}

          {/* Traffic Lights at 2 scenic positions */}
          {[430, 1035].map((lx) => (
            <g key={lx} transform={`translate(${lx}, 38)`}>
              <rect x="4.8" y="21" width="3.4" height="32" fill="#475569" />
              <rect
                x="0"
                y="0"
                width="13"
                height="23"
                rx="3.5"
                fill="#0F172A"
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <circle cx="6.5" cy="5.8" r="2.3" fill="#EF4444" />
              <circle cx="6.5" cy="11.5" r="2.3" fill="#FACC15" />
              <circle cx="6.5" cy="17.2" r="2.3" fill="#22C55E" />
            </g>
          ))}
        </g>

        {/* Curb & Full-Width Asphalt Highway */}
        <rect x="0" y="88" width="1440" height="4" fill="#CBD5E1" />
        <rect x="0" y="92" width="1440" height="40" fill="url(#sijalan-asphalt-wide)" />
        <rect x="0" y="128" width="1440" height="4" fill="#0F172A" />

        {/* Seamless Scrolling White Dashed Road Markings (72px interval) */}
        <g className="animate-sijalan-road">
          {Array.from({ length: 24 }).map((_, i) => (
            <rect
              key={i}
              x={i * 72}
              y="110"
              width="36"
              height="4.2"
              rx="2.1"
              fill="#F8FAFC"
              opacity="0.92"
            />
          ))}
        </g>

        {/* VEHICLE 1: Bus Angkutan Umum Dishub (Indigo / Putih / Kuning) */}
        <g transform="translate(0, 67)">
          <g className="animate-sijalan-vehicle-1">
            <g className="animate-sijalan-bounce">
              <ellipse cx="48" cy="45" rx="44" ry="4" fill="#0F172A" opacity="0.35" />
              <rect x="4" y="8" width="88" height="31" rx="7" fill="#5B6AC4" stroke="#0B2A4A" strokeWidth="2" />
              <path d="M11 8 H85 C89 8 92 11 92 15 H4 C4 11 7 8 11 8 Z" fill="#FFFFFF" />
              <rect x="5" y="27" width="86" height="4.5" fill="#FBBF24" />
              <rect x="11" y="15" width="14" height="10" rx="2.5" fill="#E0F2FE" />
              <rect x="29" y="15" width="14" height="10" rx="2.5" fill="#E0F2FE" />
              <rect x="47" y="15" width="14" height="10" rx="2.5" fill="#E0F2FE" />
              <rect x="65" y="15" width="21" height="10" rx="2.5" fill="#BAE6FD" />
              <circle cx="91" cy="33" r="2.8" fill="#FEF08A" />
              <polygon points="93,31 114,26 114,39 93,35" fill="#FEF08A" opacity="0.28" />
              <rect x="3" y="30" width="3" height="5" rx="1" fill="#EF4444" />
              <circle cx="22" cy="39" r="7" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="22" cy="39" r="3" fill="#94A3B8" />
              <circle cx="72" cy="39" r="7" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="72" cy="39" r="3" fill="#94A3B8" />
            </g>
          </g>
        </g>

        {/* VEHICLE 2: Mobil Dinas Patroli Dishub (Biru Dongker + Sirine Kuning Berkedip) */}
        <g transform="translate(0, 73)">
          <g className="animate-sijalan-vehicle-2">
            <g className="animate-sijalan-bounce">
              <ellipse cx="36" cy="39" rx="34" ry="3.5" fill="#0F172A" opacity="0.35" />
              <circle cx="34" cy="4" r="6" fill="#FBBF24" opacity="0.35" className="animate-sijalan-beacon" />
              <rect x="30" y="2" width="8" height="4.5" rx="2" fill="#F59E0B" stroke="#0B2A4A" strokeWidth="1.2" />
              <path
                d="M16 17 L24 7 H46 L56 17 Z"
                fill="#FFFFFF"
                stroke="#0B2A4A"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path d="M25.5 9.5 H34 V16 H19.5 Z" fill="#BAE6FD" />
              <path d="M36.5 9.5 H45 L52 16 H36.5 Z" fill="#7DD3FC" />
              <rect x="5" y="16.5" width="64" height="16.5" rx="5.5" fill="#0B2A4A" stroke="#0B2A4A" strokeWidth="2" />
              <rect x="7" y="22.5" width="60" height="4" fill="#4FB6F8" />
              <rect x="26" y="22.5" width="18" height="4" fill="#FBBF24" />
              <circle cx="68" cy="24" r="2.6" fill="#FEF08A" />
              <polygon points="70,22 88,18 88,29 70,26" fill="#FEF08A" opacity="0.26" />
              <circle cx="20" cy="33" r="6.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="20" cy="33" r="2.8" fill="#CBD5E1" />
              <circle cx="54" cy="33" r="6.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="54" cy="33" r="2.8" fill="#CBD5E1" />
            </g>
          </g>
        </g>

        {/* VEHICLE 3: Mobil Operasional TSPK / Keselamatan (Putih + Toska + Strip Kuning) */}
        <g transform="translate(0, 71)">
          <g className="animate-sijalan-vehicle-3">
            <g className="animate-sijalan-bounce">
              <ellipse cx="38" cy="41" rx="35" ry="3.5" fill="#0F172A" opacity="0.35" />
              <rect x="14" y="5" width="32" height="3" rx="1.5" fill="#0F766E" />
              <path
                d="M8 12 C8 9 10.5 7 14 7 H52 C56 7 59 9.5 62 15 L69 20 C72 21.5 73 24 73 27 V32 C73 34 71.5 35 69.5 35 H11 C9 35 8 33.5 8 31.5 Z"
                fill="#FFFFFF"
                stroke="#0B2A4A"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M9 24 H72 V31.5 C72 33 71 34 69.5 34 H11 C9.5 34 9 33 9 31.5 Z"
                fill="#2BB8B5"
              />
              <rect x="10" y="23" width="61" height="3" fill="#F6B744" />
              <rect x="14" y="11" width="16" height="9" rx="2" fill="#CCFBF1" />
              <rect x="33" y="11" width="14" height="9" rx="2" fill="#CCFBF1" />
              <path d="M50 11 H55 L60 20 H50 Z" fill="#99F6E4" />
              <circle cx="71.5" cy="27" r="2.5" fill="#FEF08A" />
              <polygon points="73,25 90,21 90,32 73,29" fill="#FEF08A" opacity="0.25" />
              <circle cx="22" cy="35" r="6.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="22" cy="35" r="2.8" fill="#CBD5E1" />
              <circle cx="57" cy="35" r="6.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="57" cy="35" r="2.8" fill="#CBD5E1" />
            </g>
          </g>
        </g>

        {/* VEHICLE 4: Mobil Dinas SPPD / Sekretariat (Biru Langit Cerah + Putih) */}
        <g transform="translate(0, 73)">
          <g className="animate-sijalan-vehicle-4">
            <g className="animate-sijalan-bounce">
              <ellipse cx="36" cy="39" rx="34" ry="3.5" fill="#0F172A" opacity="0.35" />
              <path
                d="M15 17 L23 7.5 H45 L55 17 Z"
                fill="#FFFFFF"
                stroke="#0B2A4A"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path d="M24.5 10 H33.5 V16 H19 Z" fill="#E0F2FE" />
              <path d="M36 10 H44.5 L51 16 H36 Z" fill="#BAE6FD" />
              <rect x="6" y="16.5" width="62" height="16.5" rx="5.5" fill="#4FB6F8" stroke="#0B2A4A" strokeWidth="2" />
              <rect x="8" y="23" width="58" height="3.2" fill="#FFFFFF" opacity="0.9" />
              <circle cx="67" cy="24" r="2.5" fill="#FEF08A" />
              <polygon points="69,22 86,18 86,29 69,26" fill="#FEF08A" opacity="0.25" />
              <rect x="5" y="22" width="3" height="5" rx="1" fill="#EF4444" />
              <circle cx="20" cy="33" r="6.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="20" cy="33" r="2.8" fill="#CBD5E1" />
              <circle cx="53" cy="33" r="6.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
              <circle cx="53" cy="33" r="2.8" fill="#CBD5E1" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
