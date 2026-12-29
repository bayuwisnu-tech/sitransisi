import React from 'react';

interface MascotProps {
  bubbleText?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Mascot: React.FC<MascotProps> = ({ bubbleText = 'Halo!', size = 'md' }) => {
  const dims =
    size === 'sm' ? 'w-16 h-16' : size === 'lg' ? 'w-28 h-28' : 'w-24 h-24';

  return (
    <div className="relative inline-flex items-end select-none">
      {bubbleText && (
        <div className="relative mr-[-10px] mb-2 z-10 bg-[#BCE3FF] text-[#1B2A4A] font-display font-bold text-xs sm:text-sm px-3.5 py-1.5 rounded-2xl rounded-br-sm border-2 border-[#1B2A4A]/15 shadow-sm whitespace-nowrap">
          {bubbleText}
        </div>
      )}
      <svg
        viewBox="0 0 120 120"
        className={`${dims} drop-shadow-sm shrink-0`}
        aria-label="Maskot SITRANSISI"
      >
        {/* Ears */}
        <path
          d="M28 45 L22 18 L50 32 Z"
          fill="#FFB82E"
          stroke="#1B2A4A"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path d="M30 41 L27 25 L43 34 Z" fill="#FFE082" />
        <path
          d="M92 45 L98 18 L70 32 Z"
          fill="#FFB82E"
          stroke="#1B2A4A"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path d="M90 41 L93 25 L77 34 Z" fill="#FFE082" />

        {/* Head */}
        <ellipse
          cx="60"
          cy="64"
          rx="39"
          ry="34"
          fill="#FFC83D"
          stroke="#1B2A4A"
          strokeWidth="3.5"
        />

        {/* Dishub Mini Cap */}
        <path
          d="M36 33 Q60 16 84 33 L80 42 Q60 36 40 42 Z"
          fill="#1E5AA8"
          stroke="#1B2A4A"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M38 41 Q60 35 82 41 Q60 46 38 41 Z"
          fill="#1B2A4A"
        />
        <circle cx="60" cy="31" r="4.5" fill="#FFD147" stroke="#1B2A4A" strokeWidth="2" />

        {/* Cheeks */}
        <ellipse cx="34" cy="70" rx="6" ry="3.8" fill="#FF8A65" opacity="0.55" />
        <ellipse cx="86" cy="70" rx="6" ry="3.8" fill="#FF8A65" opacity="0.55" />

        {/* Eyes */}
        <circle cx="44" cy="61" r="8" fill="#FFFFFF" stroke="#1B2A4A" strokeWidth="2.8" />
        <circle cx="45.5" cy="61" r="4.2" fill="#1B2A4A" />
        <circle cx="47" cy="59" r="1.5" fill="#FFFFFF" />

        <circle cx="76" cy="61" r="8" fill="#FFFFFF" stroke="#1B2A4A" strokeWidth="2.8" />
        <circle cx="74.5" cy="61" r="4.2" fill="#1B2A4A" />
        <circle cx="76" cy="59" r="1.5" fill="#FFFFFF" />

        {/* Nose & Smile */}
        <polygon points="56,68 64,68 60,72" fill="#1B2A4A" />
        <path
          d="M52 74 Q60 83 68 74"
          fill="#F26444"
          stroke="#1B2A4A"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Whiskers */}
        <line x1="15" y1="62" x2="27" y2="64" stroke="#1B2A4A" strokeWidth="3" strokeLinecap="round" />
        <line x1="14" y1="71" x2="27" y2="70" stroke="#1B2A4A" strokeWidth="3" strokeLinecap="round" />
        <line x1="105" y1="62" x2="93" y2="64" stroke="#1B2A4A" strokeWidth="3" strokeLinecap="round" />
        <line x1="106" y1="71" x2="93" y2="70" stroke="#1B2A4A" strokeWidth="3" strokeLinecap="round" />

        {/* Waving Paw */}
        <ellipse
          cx="22"
          cy="89"
          rx="10"
          ry="8"
          transform="rotate(-18 22 89)"
          fill="#FFC83D"
          stroke="#1B2A4A"
          strokeWidth="3"
        />
      </svg>
    </div>
  );
};

export const SkyBackdropDecor: React.FC = () => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden no-print z-0" aria-hidden="true">
    {/* Sparkle top right */}
    <svg className="absolute top-6 right-8 w-10 h-10 text-[#FFD147]" viewBox="0 0 40 40" fill="currentColor">
      <path d="M20 2 L24 16 L38 20 L24 24 L20 38 L16 24 L2 20 L16 16 Z" />
    </svg>
    {/* Sparkle bottom left */}
    <svg className="absolute bottom-10 left-8 w-8 h-8 text-[#FFE082]" viewBox="0 0 40 40" fill="currentColor">
      <path d="M20 2 L24 16 L38 20 L24 24 L20 38 L16 24 L2 20 L16 16 Z" />
    </svg>
    {/* Floating colorful dots */}
    <div className="absolute top-28 left-6 w-4 h-4 rounded-full bg-[#FFD147]" />
    <div className="absolute top-1/2 left-5 w-3.5 h-3.5 rounded-full bg-[#F26444]" />
    <div className="absolute top-1/3 right-6 w-3.5 h-3.5 rounded-full bg-white/75" />
    <div className="absolute bottom-28 right-8 w-4 h-4 rounded-full bg-[#FFD147]" />
  </div>
);
