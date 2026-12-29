import React from 'react';

export const LoginIllustration: React.FC<{ className?: string }> = ({ className = 'w-60 h-60' }) => (
  <svg viewBox="0 0 240 240" className={className} aria-label="Ilustrasi SITRANSISI">
    {/* Soft blush pastel circle backdrop matching reference */}
    <circle cx="120" cy="122" r="94" fill="#FDE4DC" />
    {/* Sparkles */}
    <circle cx="44" cy="64" r="5" fill="#4FB6F8" opacity="0.65" />
    <circle cx="198" cy="72" r="6" fill="#F6B744" opacity="0.75" />
    <circle cx="192" cy="176" r="4.5" fill="#53D3D1" opacity="0.75" />

    {/* Floating Document / Tablet */}
    <rect
      x="68"
      y="42"
      width="104"
      height="142"
      rx="18"
      fill="#FFFFFF"
      stroke="#1E293B"
      strokeWidth="2.5"
    />
    {/* Header bar inside document */}
    <rect x="84" y="60" width="54" height="10" rx="5" fill="#4FB6F8" />
    <rect x="84" y="76" width="72" height="6" rx="3" fill="#E2E8F0" />

    {/* Checklist rows */}
    {[96, 118, 140, 160].map((y, idx) => (
      <g key={y}>
        <rect
          x="84"
          y={y}
          width="14"
          height="14"
          rx="4"
          fill={idx < 3 ? '#53D3D1' : '#F6B744'}
          stroke="#1E293B"
          strokeWidth="1.8"
        />
        <path
          d={`M${87} ${y + 7} L${90} ${y + 10} L${95} ${y + 4}`}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="106" y={y + 3} width={idx % 2 === 0 ? 50 : 42} height="7" rx="3.5" fill="#CBD5E1" />
      </g>
    ))}

    {/* Friendly character silhouette peeking / holding pen */}
    <circle cx="176" cy="128" r="18" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
    <path
      d="M161 124 Q176 105 191 124"
      fill="#1E293B"
    />
    <circle cx="171" cy="129" r="1.8" fill="#1E293B" />
    <circle cx="181" cy="129" r="1.8" fill="#1E293B" />
    <path d="M172 135 Q176 139 180 135" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />

    <path
      d="M148 188 C148 158 162 150 176 150 C190 150 202 160 202 188 Z"
      fill="#4FB6F8"
      stroke="#1E293B"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {/* Pen arm */}
    <path
      d="M158 164 L132 146"
      stroke="#1E293B"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <circle cx="130" cy="145" r="4" fill="#F6B744" stroke="#1E293B" strokeWidth="1.8" />
  </svg>
);

export const HeroBannerIllustration: React.FC<{ className?: string }> = ({ className = 'w-44 h-32' }) => (
  <svg viewBox="0 0 220 150" className={className} aria-label="Ilustrasi Buat SPJ">
    {/* Decorative soft rings */}
    <circle cx="120" cy="78" r="64" fill="#FFFFFF" opacity="0.18" />
    {/* Smartphone / Document board */}
    <rect x="74" y="16" width="88" height="122" rx="16" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
    <rect x="86" y="30" width="64" height="28" rx="8" fill="#F6B744" />
    <circle cx="100" cy="44" r="7" fill="#FFFFFF" />
    <rect x="112" y="39" width="30" height="4.5" rx="2" fill="#FFFFFF" />
    <rect x="112" y="47" width="22" height="4" rx="2" fill="#FFFFFF" opacity="0.8" />

    <rect x="86" y="66" width="64" height="28" rx="8" fill="#4FB6F8" />
    <circle cx="100" cy="80" r="7" fill="#FFFFFF" />
    <rect x="112" y="75" width="30" height="4.5" rx="2" fill="#FFFFFF" />
    <rect x="112" y="83" width="24" height="4" rx="2" fill="#FFFFFF" opacity="0.8" />

    <rect x="86" y="102" width="64" height="24" rx="8" fill="#53D3D1" />
    <rect x="96" y="111" width="44" height="5" rx="2.5" fill="#FFFFFF" />

    {/* Floating check badge */}
    <circle cx="164" cy="44" r="16" fill="#53D3D1" stroke="#FFFFFF" strokeWidth="3" />
    <path
      d="M157 44 L162 49 L172 39"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const UserAvatar: React.FC<{ kode: string; color?: string }> = ({ kode, color = '#4FB6F8' }) => (
  <div
    className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm text-white shadow-sm ring-4 ring-white shrink-0"
    style={{ backgroundColor: color }}
  >
    {kode.slice(0, 3)}
  </div>
);

// Keep backwards-compatible export name if referenced elsewhere
export const Mascot: React.FC<{ bubbleText?: string; size?: 'sm' | 'md' | 'lg' }> = () => (
  <LoginIllustration className="w-28 h-28" />
);
