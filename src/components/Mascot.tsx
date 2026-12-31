import React from 'react';

/**
 * Cute friendly mascot for the Hero Banner ("Buat SPJ SPPD Lebih Cepat & Rapi!")
 */
export const HeroBannerIllustration: React.FC<{ className?: string }> = ({
  className = 'w-52 h-44',
}) => (
  <svg
    viewBox="0 0 220 170"
    className={`${className} animate-cute-bounce`}
    aria-label="Maskot Lucu SI-JALAN"
  >
    {/* Soft glowing backdrop circles */}
    <circle cx="118" cy="88" r="68" fill="#FFFFFF" opacity="0.18" />
    <circle cx="118" cy="88" r="50" fill="#FFFFFF" opacity="0.14" />

    {/* Floating sparkles & stars */}
    <path
      d="M36 42 L39 49 L46 52 L39 55 L36 62 L33 55 L26 52 L33 49 Z"
      fill="#FFE082"
    />
    <path
      d="M192 34 L194.5 40 L200 42.5 L194.5 45 L192 51 L189.5 45 L184 42.5 L189.5 40 Z"
      fill="#FFFFFF"
    />
    <circle cx="48" cy="126" r="5" fill="#FFE082" opacity="0.9" />
    <circle cx="188" cy="122" r="4" fill="#53D3D1" />

    {/* Cute Paper Plane flying top-left */}
    <g transform="translate(24, 68) rotate(-14)">
      <path
        d="M0 14 L34 0 L24 24 L15 16 Z"
        fill="#FFFFFF"
        stroke="#0B2A4A"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M34 0 L15 16 L16 25" fill="none" stroke="#0B2A4A" strokeWidth="1.8" />
    </g>

    {/* Cute Mascot Character (Smiling Petugas Dishub Chibi) */}
    {/* Body / Jacket */}
    <path
      d="M78 148 C78 118 92 108 116 108 C140 108 154 118 154 148 Z"
      fill="#0B2A4A"
      stroke="#FFFFFF"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    {/* Cute tie & collar */}
    <polygon points="110,110 122,110 116,126" fill="#FFFFFF" />
    <polygon points="114,118 118,118 119,134 116,138 113,134" fill="#F6B744" />

    {/* Head */}
    <circle cx="116" cy="74" r="32" fill="#FFF2E2" stroke="#0B2A4A" strokeWidth="2.8" />
    {/* Cute Ears */}
    <circle cx="84" cy="76" r="6" fill="#FFF2E2" stroke="#0B2A4A" strokeWidth="2.4" />
    <circle cx="148" cy="76" r="6" fill="#FFF2E2" stroke="#0B2A4A" strokeWidth="2.4" />

    {/* Cute Official Cap */}
    <path
      d="M84 62 C88 38 144 38 148 62 Z"
      fill="#0B2A4A"
      stroke="#0B2A4A"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M80 62 Q116 54 152 62 Q116 68 80 62 Z"
      fill="#164E87"
      stroke="#0B2A4A"
      strokeWidth="2.2"
    />
    {/* Cap gold emblem */}
    <circle cx="116" cy="49" r="5" fill="#F6B744" stroke="#FFFFFF" strokeWidth="1.4" />

    {/* Kawaii Eyes with shine */}
    <circle cx="104" cy="76" r="4.2" fill="#0B2A4A" />
    <circle cx="102.5" cy="74.4" r="1.5" fill="#FFFFFF" />
    <circle cx="128" cy="76" r="4.2" fill="#0B2A4A" />
    <circle cx="126.5" cy="74.4" r="1.5" fill="#FFFFFF" />

    {/* Rosy Cheeks */}
    <ellipse cx="94" cy="84" rx="5.5" ry="3.2" fill="#FF9EB5" opacity="0.7" />
    <ellipse cx="138" cy="84" rx="5.5" ry="3.2" fill="#FF9EB5" opacity="0.7" />

    {/* Happy Smile */}
    <path
      d="M108 86 Q116 94 124 86"
      fill="none"
      stroke="#0B2A4A"
      strokeWidth="2.6"
      strokeLinecap="round"
    />

    {/* Cute Mini Clipboard held on right */}
    <g transform="translate(136, 92) rotate(8)">
      <rect
        x="0"
        y="4"
        width="44"
        height="54"
        rx="10"
        fill="#FFFFFF"
        stroke="#0B2A4A"
        strokeWidth="2.4"
      />
      <rect x="13" y="0" width="18" height="8" rx="4" fill="#F6B744" stroke="#0B2A4A" strokeWidth="1.8" />
      {/* Mini checklist lines */}
      <circle cx="11" cy="20" r="3.5" fill="#53D3D1" />
      <rect x="18" y="18" width="17" height="4" rx="2" fill="#CBD5E1" />
      <circle cx="11" cy="32" r="3.5" fill="#4FB6F8" />
      <rect x="18" y="30" width="15" height="4" rx="2" fill="#CBD5E1" />
      <circle cx="11" cy="44" r="3.5" fill="#F6B744" />
      <rect x="18" y="42" width="18" height="4" rx="2" fill="#CBD5E1" />
    </g>

    {/* Cute Waving Hand on left */}
    <circle cx="76" cy="118" r="8" fill="#FFF2E2" stroke="#0B2A4A" strokeWidth="2.4" />
  </svg>
);

/**
 * Cute Kawaii Folder/Document Mascot for Total SPJ Card
 */
export const CuteTotalSpjIcon: React.FC<{ className?: string }> = ({
  className = 'w-24 h-24',
}) => (
  <svg
    viewBox="0 0 88 88"
    className={`${className} animate-cute-bounce`}
    aria-label="Ikon Lucu Total SPJ"
  >
    {/* Sparkles */}
    <path d="M74 14 L76 19 L81 21 L76 23 L74 28 L72 23 L67 21 L72 19 Z" fill="#FFE082" />
    <circle cx="14" cy="24" r="3.5" fill="#FFFFFF" opacity="0.85" />

    {/* Back paper sheet peeking out */}
    <rect
      x="20"
      y="14"
      width="44"
      height="50"
      rx="10"
      fill="#E0E7FF"
      stroke="#1E293B"
      strokeWidth="2.4"
      transform="rotate(-7 42 39)"
    />
    {/* Front Cute Folder / Document */}
    <path
      d="M16 28 C16 23 20 20 25 20 L38 20 L43 26 L67 26 C72 26 75 29 75 34 L75 66 C75 71 71 75 66 75 L25 75 C20 75 16 71 16 66 Z"
      fill="#FFFFFF"
      stroke="#1E293B"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    {/* Folder top accent */}
    <path
      d="M18 33 L73 33 L73 39 L18 39 Z"
      fill="#C7D2FE"
      opacity="0.7"
    />
    {/* Kawaii Face */}
    <circle cx="36" cy="52" r="3.6" fill="#1E293B" />
    <circle cx="34.8" cy="50.7" r="1.2" fill="#FFFFFF" />
    <circle cx="55" cy="52" r="3.6" fill="#1E293B" />
    <circle cx="53.8" cy="50.7" r="1.2" fill="#FFFFFF" />
    {/* Rosy Cheeks */}
    <ellipse cx="29" cy="58" rx="4.5" ry="2.5" fill="#FDA4AF" opacity="0.85" />
    <ellipse cx="62" cy="58" rx="4.5" ry="2.5" fill="#FDA4AF" opacity="0.85" />
    {/* Cute Smile */}
    <path
      d="M41 59 Q45.5 64 50 59"
      fill="none"
      stroke="#1E293B"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Cute Kawaii Verified Medal/Star Mascot for Terverifikasi Card
 */
export const CuteVerifiedIcon: React.FC<{ className?: string }> = ({
  className = 'w-24 h-24',
}) => (
  <svg
    viewBox="0 0 88 88"
    className={`${className} animate-cute-wiggle`}
    aria-label="Ikon Lucu Terverifikasi"
  >
    {/* Sparkles */}
    <path d="M16 14 L18 19 L23 21 L18 23 L16 28 L14 23 L9 21 L14 19 Z" fill="#FFE082" />
    <circle cx="74" cy="22" r="3.5" fill="#FFFFFF" opacity="0.9" />

    {/* Cute Ribbon Tails */}
    <path
      d="M32 58 L24 80 L35 74 L42 82 L44 62 Z"
      fill="#FFE082"
      stroke="#1E293B"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M56 58 L64 80 L53 74 L46 82 L44 62 Z"
      fill="#F6B744"
      stroke="#1E293B"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />

    {/* Scalloped Medal Body */}
    <circle cx="44" cy="40" r="26" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.6" />
    <circle cx="44" cy="40" r="20" fill="#CCFBF1" />

    {/* Kawaii Happy Eyes (curved happy arcs!) */}
    <path
      d="M32 39 Q35.5 34 39 39"
      fill="none"
      stroke="#1E293B"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M49 39 Q52.5 34 56 39"
      fill="none"
      stroke="#1E293B"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    {/* Rosy Cheeks */}
    <ellipse cx="30" cy="44" rx="4" ry="2.2" fill="#FDA4AF" opacity="0.85" />
    <ellipse cx="58" cy="44" rx="4" ry="2.2" fill="#FDA4AF" opacity="0.85" />
    {/* Happy Smile */}
    <path
      d="M39 46 Q44 51 49 46"
      fill="none"
      stroke="#1E293B"
      strokeWidth="2.4"
      strokeLinecap="round"
    />

    {/* Floating Green Check Mini-Badge */}
    <circle cx="65" cy="24" r="11" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.6" />
    <path
      d="M60 24 L63.5 27.5 L70 20.5"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Cute Kawaii Nota Dinas / Pencairan Anggaran Mascot
 */
export const CuteNotaDinasIcon: React.FC<{ className?: string }> = ({
  className = 'w-24 h-24',
}) => (
  <svg
    viewBox="0 0 88 88"
    className={`${className} animate-cute-bounce`}
    aria-label="Ikon Lucu Nota Dinas"
  >
    {/* Sparkles */}
    <path d="M74 14 L76 19 L81 21 L76 23 L74 28 L72 23 L67 21 L72 19 Z" fill="#FFFFFF" />
    <circle cx="15" cy="20" r="3.5" fill="#FFF7E6" opacity="0.9" />

    {/* Main Cute Nota Sheet */}
    <rect
      x="18"
      y="14"
      width="48"
      height="60"
      rx="12"
      fill="#FFFFFF"
      stroke="#1E293B"
      strokeWidth="2.6"
    />
    {/* Header bar */}
    <rect x="27" y="24" width="30" height="6" rx="3" fill="#FDE68A" />
    <rect x="27" y="34" width="20" height="4.5" rx="2.2" fill="#E2E8F0" />

    {/* Kawaii Face */}
    <circle cx="34" cy="50" r="3.5" fill="#1E293B" />
    <circle cx="32.8" cy="48.8" r="1.2" fill="#FFFFFF" />
    <circle cx="50" cy="50" r="3.5" fill="#1E293B" />
    <circle cx="48.8" cy="48.8" r="1.2" fill="#FFFFFF" />
    {/* Rosy Cheeks */}
    <ellipse cx="27" cy="56" rx="4" ry="2.2" fill="#FDA4AF" opacity="0.85" />
    <ellipse cx="57" cy="56" rx="4" ry="2.2" fill="#FDA4AF" opacity="0.85" />
    {/* Cute Smile */}
    <path
      d="M38 56 Q42 61 46 56"
      fill="none"
      stroke="#1E293B"
      strokeWidth="2.4"
      strokeLinecap="round"
    />

    {/* Cute Gold Coin Rp Badge floating bottom-right */}
    <circle cx="67" cy="61" r="13" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2.8" />
    <text
      x="67"
      y="65.5"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="11"
      fontWeight="800"
      fontFamily="sans-serif"
    >
      Rp
    </text>
  </svg>
);

const BIDANG_META: Record<
  string,
  { title: string; bgFrom: string; bgTo: string; ring: string }
> = {
  ADM: {
    title: 'Admin Utama SI-JALAN',
    bgFrom: '#1E3A8A',
    bgTo: '#0B2A4A',
    ring: '#93C5FD',
  },
  SEK: {
    title: 'Sekretariat',
    bgFrom: '#4FB6F8',
    bgTo: '#1C7ED6',
    ring: '#BAE6FD',
  },
  LL: {
    title: 'Bidang Lalu Lintas',
    bgFrom: '#FBBF24',
    bgTo: '#D97706',
    ring: '#FDE68A',
  },
  ANG: {
    title: 'Bidang Angkutan',
    bgFrom: '#818CF8',
    bgTo: '#4F46E5',
    ring: '#C7D2FE',
  },
  TSPK: {
    title: 'Bidang Teknik Sarana, Prasarana dan Keselamatan (TSPK)',
    bgFrom: '#2DD4BF',
    bgTo: '#0F766E',
    ring: '#99F6E4',
  },
};

function resolveBidangKey(kode: string): 'ADM' | 'SEK' | 'LL' | 'ANG' | 'TSPK' {
  const k = String(kode || '').trim().toUpperCase();
  if (k === 'ADM' || k === 'ADMIN' || k === 'SUPER_ADMIN') return 'ADM';
  if (k === 'LL' || k === 'LALULINTAS' || k === 'LALU LINTAS') return 'LL';
  if (k === 'ANG' || k === 'ANGKUTAN') return 'ANG';
  if (k === 'TSPK') return 'TSPK';
  return 'SEK';
}

export const UserAvatar: React.FC<{
  kode: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}> = ({ kode, size = 'md' }) => {
  const key = resolveBidangKey(kode);
  const meta = BIDANG_META[key];
  const uid = React.useId().replace(/:/g, '');
  const sizeCls =
    size === 'xs'
      ? 'w-5 h-5'
      : size === 'sm'
        ? 'w-9 h-9'
        : size === 'lg'
          ? 'w-12 h-12'
          : 'w-11 h-11';
  const ringCls = size === 'xs' ? 'ring-1 ring-white/80' : 'ring-2 ring-white shadow-md';

  return (
    <div
      title={meta.title}
      aria-label={meta.title}
      className={`${sizeCls} rounded-full flex items-center justify-center shrink-0 overflow-hidden ${ringCls}`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={meta.bgFrom} />
            <stop offset="100%" stopColor={meta.bgTo} />
          </linearGradient>
        </defs>

        {/* Circular gradient emblem base */}
        <circle cx="32" cy="32" r="32" fill={`url(#bg-${uid})`} />
        {/* Subtle inner shine ring */}
        <circle
          cx="32"
          cy="32"
          r="28.5"
          fill="none"
          stroke={meta.ring}
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <ellipse cx="24" cy="14" rx="14" ry="6" fill="#FFFFFF" opacity="0.16" />

        {/* 1. ADMIN UTAMA — Perisai Mahkota Kendali Master */}
        {key === 'ADM' && (
          <g>
            {/* Outer shield */}
            <path
              d="M32 11 L48 17.5 V31.5 C48 42.5 41.2 50.2 32 54 C22.8 50.2 16 42.5 16 31.5 V17.5 Z"
              fill="#FFFFFF"
              fillOpacity="0.15"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Crown on top */}
            <path
              d="M22.5 31 L24.5 21.5 L29.5 26 L32 19.5 L34.5 26 L39.5 21.5 L41.5 31 Z"
              fill="#FBBF24"
              stroke="#FFFFFF"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <rect x="22.5" y="32.5" width="19" height="3.5" rx="1.7" fill="#FDE68A" />
            {/* Star check bottom */}
            <path
              d="M27.5 42 L30.8 45.2 L37 38.8"
              fill="none"
              stroke="#53D3D1"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 2. SEKRETARIAT — Dokumen Resmi, Pena & Stempel Koordinasi */}
        {key === 'SEK' && (
          <g>
            {/* Back sheet */}
            <rect
              x="21"
              y="13"
              width="25"
              height="33"
              rx="4.5"
              fill="#BAE6FD"
              opacity="0.55"
              transform="rotate(6 33 30)"
            />
            {/* Front official document */}
            <rect
              x="17"
              y="14"
              width="26"
              height="34"
              rx="4.5"
              fill="#FFFFFF"
            />
            {/* Header & text lines */}
            <rect x="21.5" y="20" width="17" height="3.2" rx="1.6" fill="#1C7ED6" />
            <rect x="21.5" y="26.5" width="17" height="2.4" rx="1.2" fill="#94A3B8" />
            <rect x="21.5" y="31.5" width="13" height="2.4" rx="1.2" fill="#94A3B8" />
            <rect x="21.5" y="36.5" width="10" height="2.4" rx="1.2" fill="#CBD5E1" />
            {/* Official golden seal / check badge */}
            <circle cx="43" cy="43" r="9.5" fill="#FBBF24" stroke="#1C7ED6" strokeWidth="2" />
            <path
              d="M39.2 43 L41.8 45.6 L46.8 40.4"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 3. BIDANG LALU LINTAS — Lampu Lalu Lintas 3 Warna & Jalan Raya */}
        {key === 'LL' && (
          <g>
            {/* Road perspective bottom */}
            <path d="M12 52 L22 39 H42 L52 52 Z" fill="#1E293B" opacity="0.35" />
            <line
              x1="32"
              y1="42"
              x2="32"
              y2="50"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeDasharray="3 2.5"
              strokeLinecap="round"
            />
            {/* Traffic light housing */}
            <rect
              x="22"
              y="10"
              width="20"
              height="36"
              rx="6"
              fill="#0F172A"
              stroke="#FFFFFF"
              strokeWidth="2.2"
            />
            {/* Side visors */}
            <path d="M21 16 L16.5 18 V20.5 L21 19 Z" fill="#FFFFFF" opacity="0.9" />
            <path d="M21 25.5 L16.5 27.5 V30 L21 28.5 Z" fill="#FFFFFF" opacity="0.9" />
            <path d="M43 16 L47.5 18 V20.5 L43 19 Z" fill="#FFFFFF" opacity="0.9" />
            <path d="M43 25.5 L47.5 27.5 V30 L43 28.5 Z" fill="#FFFFFF" opacity="0.9" />
            {/* Red, Yellow, Green lights */}
            <circle cx="32" cy="18.5" r="4" fill="#EF4444" />
            <circle cx="32" cy="28" r="4" fill="#FACC15" />
            <circle cx="32" cy="37.5" r="4" fill="#22C55E" />
            {/* Pole */}
            <rect x="29.5" y="46" width="5" height="7" rx="1.5" fill="#FFFFFF" />
          </g>
        )}

        {/* 4. BIDANG ANGKUTAN — Bus Angkutan Umum Modern Tampak Depan */}
        {key === 'ANG' && (
          <g>
            {/* Side mirrors */}
            <rect x="11.5" y="21" width="3.5" height="7.5" rx="1.5" fill="#FFFFFF" />
            <rect x="49" y="21" width="3.5" height="7.5" rx="1.5" fill="#FFFFFF" />
            {/* Bus main body */}
            <rect
              x="16"
              y="13"
              width="32"
              height="33"
              rx="6.5"
              fill="#FFFFFF"
            />
            {/* Route destination board */}
            <rect x="23" y="16" width="18" height="3.2" rx="1.6" fill="#4F46E5" />
            {/* Panoramic windshield */}
            <rect x="19.5" y="21.5" width="25" height="12.5" rx="3" fill="#4F46E5" />
            {/* Windshield reflection */}
            <path
              d="M22 31 L27 23.5 H30 L25 31 Z"
              fill="#FFFFFF"
              opacity="0.35"
            />
            {/* Headlights */}
            <circle cx="22.5" cy="39.5" r="2.7" fill="#FBBF24" />
            <circle cx="41.5" cy="39.5" r="2.7" fill="#FBBF24" />
            {/* Front grille */}
            <rect x="28" y="38.2" width="8" height="2.6" rx="1.3" fill="#818CF8" />
            {/* Wheels */}
            <rect x="19" y="45.5" width="6.5" height="6" rx="2" fill="#0F172A" />
            <rect x="38.5" y="45.5" width="6.5" height="6" rx="2" fill="#0F172A" />
            {/* Road line */}
            <line
              x1="13"
              y1="52.5"
              x2="51"
              y2="52.5"
              stroke="#C7D2FE"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* 5. BIDANG TSPK — Perisai Keselamatan + Roda Gigi Teknik Sarana & Prasarana */}
        {key === 'TSPK' && (
          <g>
            {/* Safety Shield */}
            <path
              d="M32 10.5 L48.5 17 V31 C48.5 42.5 41.5 50.2 32 54 C22.5 50.2 15.5 42.5 15.5 31 V17 Z"
              fill="#FFFFFF"
            />
            {/* Inner safety teal shield */}
            <path
              d="M32 14.5 L44.5 19.6 V31 C44.5 39.8 39.2 46 32 49.4 C24.8 46 19.5 39.8 19.5 31 V19.6 Z"
              fill="#0F766E"
            />
            {/* Precision Engineering Gear inside shield */}
            <g transform="translate(32, 31.5)">
              <circle cx="0" cy="0" r="8" fill="none" stroke="#FBBF24" strokeWidth="3.2" strokeDasharray="3.4 2.8" />
              <circle cx="0" cy="0" r="5.5" fill="#FBBF24" />
              <circle cx="0" cy="0" r="2.6" fill="#0F766E" />
            </g>
            {/* Safety check spark badge bottom-right */}
            <circle cx="46" cy="44" r="7.5" fill="#22C55E" stroke="#FFFFFF" strokeWidth="2" />
            <path
              d="M42.8 44 L45 46.2 L49.4 41.8"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
