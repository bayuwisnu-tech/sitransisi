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

export const UserAvatar: React.FC<{ kode: string; color?: string }> = ({
  kode,
  color = '#4FB6F8',
}) => (
  <div
    className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm text-white shadow-sm ring-4 ring-white shrink-0"
    style={{ backgroundColor: color }}
  >
    {kode.slice(0, 3)}
  </div>
);
