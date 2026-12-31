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

      {/* Crisp Brand Wordmark + Animated SI-JALAN Highway Vehicles Loop */}
      {showText && (
        <div className="mt-1 text-center w-full flex flex-col items-center">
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

          {/* Bigger Looping Dishub Road & Vehicles Animation ("SI-JALAN") */}
          <div
            className={`relative mt-4 overflow-hidden rounded-2xl border-[1.5px] border-[#B8D7F4] bg-gradient-to-b from-[#DFF2FF] via-[#EFF8FF] to-[#E2EEF9] shadow-[0_10px_24px_rgba(15,39,71,0.1)] ${
              isLg ? 'w-full max-w-[400px] h-28 sm:h-32' : 'w-64 h-20'
            }`}
            aria-label="Animasi Kendaraan Jalan Terus SI-JALAN"
          >
            <svg
              viewBox="0 0 400 120"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full block"
            >
              <defs>
                <linearGradient id="sijalan-sky" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#CBEBFF" />
                  <stop offset="68%" stopColor="#F1F9FF" />
                  <stop offset="100%" stopColor="#DCF0E8" />
                </linearGradient>
                <linearGradient id="sijalan-asphalt" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#334155" />
                  <stop offset="100%" stopColor="#1E293B" />
                </linearGradient>
              </defs>

              {/* Sky Backdrop */}
              <rect x="0" y="0" width="400" height="86" fill="url(#sijalan-sky)" />

              {/* Warm Sun */}
              <circle cx="348" cy="24" r="14" fill="#FDE68A" opacity="0.9" />
              <circle cx="348" cy="24" r="9.5" fill="#FBBF24" />

              {/* Looping Soft Clouds */}
              <g className="animate-sijalan-clouds" opacity="0.88">
                <g fill="#FFFFFF">
                  <ellipse cx="48" cy="24" rx="18" ry="7" />
                  <circle cx="42" cy="20" r="8" />
                  <circle cx="54" cy="21" r="6.5" />

                  <ellipse cx="176" cy="18" rx="22" ry="7.5" />
                  <circle cx="168" cy="14" r="8.5" />
                  <circle cx="183" cy="15" r="7" />

                  <ellipse cx="292" cy="28" rx="17" ry="6.5" />
                  <circle cx="286" cy="24" r="7.5" />
                  <circle cx="298" cy="25" r="6" />

                  {/* Repeated set for seamless loop */}
                  <ellipse cx="408" cy="24" rx="18" ry="7" />
                  <circle cx="402" cy="20" r="8" />
                  <circle cx="414" cy="21" r="6.5" />

                  <ellipse cx="536" cy="18" rx="22" ry="7.5" />
                  <circle cx="528" cy="14" r="8.5" />
                  <circle cx="543" cy="15" r="7" />
                </g>
              </g>

              {/* Distant Gunung Rajabasa / Lampung Selatan Green Hills */}
              <path
                d="M0 78 Q55 38 118 66 Q182 32 252 68 Q320 42 400 72 L400 84 L0 84 Z"
                fill="#A7DFC7"
                opacity="0.7"
              />
              <path
                d="M0 82 Q70 58 145 76 Q220 52 300 78 Q355 62 400 78 L400 86 L0 86 Z"
                fill="#6EE7B7"
                opacity="0.55"
              />

              {/* Cute Roadside Trees & Traffic Light */}
              <g>
                {/* Tree left */}
                <rect x="34" y="64" width="4" height="16" rx="1.5" fill="#92400E" />
                <circle cx="36" cy="59" r="9" fill="#10B981" />
                <circle cx="32" cy="62" r="6" fill="#059669" />
                {/* Tree middle */}
                <rect x="194" y="66" width="3.5" height="14" rx="1.5" fill="#92400E" />
                <circle cx="196" cy="61" r="7.5" fill="#34D399" />
                {/* Traffic Light right-side */}
                <rect x="322" y="50" width="3.2" height="30" fill="#475569" />
                <rect x="317" y="34" width="13" height="22" rx="3.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.2" />
                <circle cx="323.5" cy="39.5" r="2.2" fill="#EF4444" />
                <circle cx="323.5" cy="45" r="2.2" fill="#FACC15" />
                <circle cx="323.5" cy="50.5" r="2.2" fill="#22C55E" />
                {/* Tree far right */}
                <rect x="368" y="64" width="4" height="16" rx="1.5" fill="#92400E" />
                <circle cx="370" cy="58" r="9.5" fill="#10B981" />
              </g>

              {/* Curb & Asphalt Road */}
              <rect x="0" y="79" width="400" height="4" fill="#CBD5E1" />
              <rect x="0" y="83" width="400" height="37" fill="url(#sijalan-asphalt)" />
              <rect x="0" y="116" width="400" height="4" fill="#0F172A" />

              {/* Seamless Scrolling White Dashed Road Markings */}
              <g className="animate-sijalan-road">
                {Array.from({ length: 10 }).map((_, i) => (
                  <rect
                    key={i}
                    x={i * 64}
                    y="99"
                    width="32"
                    height="4.2"
                    rx="2.1"
                    fill="#F8FAFC"
                    opacity="0.92"
                  />
                ))}
              </g>

              {/* VEHICLE 1: Bus Angkutan Umum Dishub (Indigo / Biru / Kuning) */}
              <g transform="translate(0, 56)">
                <g className="animate-sijalan-vehicle-1">
                  <g className="animate-sijalan-bounce">
                  {/* Soft shadow */}
                  <ellipse cx="48" cy="44" rx="44" ry="4" fill="#0F172A" opacity="0.35" />
                  {/* Bus body */}
                  <rect x="4" y="8" width="88" height="31" rx="7" fill="#5B6AC4" stroke="#0B2A4A" strokeWidth="2" />
                  {/* Roof white cap */}
                  <path d="M11 8 H85 C89 8 92 11 92 15 H4 C4 11 7 8 11 8 Z" fill="#FFFFFF" />
                  {/* Dishub yellow stripe */}
                  <rect x="5" y="27" width="86" height="4.5" fill="#FBBF24" />
                  {/* Windows */}
                  <rect x="11" y="15" width="14" height="10" rx="2.5" fill="#E0F2FE" />
                  <rect x="29" y="15" width="14" height="10" rx="2.5" fill="#E0F2FE" />
                  <rect x="47" y="15" width="14" height="10" rx="2.5" fill="#E0F2FE" />
                  <rect x="65" y="15" width="21" height="10" rx="2.5" fill="#BAE6FD" />
                  {/* Headlight & beam */}
                  <circle cx="91" cy="33" r="2.8" fill="#FEF08A" />
                  <polygon points="93,31 112,26 112,39 93,35" fill="#FEF08A" opacity="0.28" />
                  {/* Taillight */}
                  <rect x="3" y="30" width="3" height="5" rx="1" fill="#EF4444" />
                  {/* Wheels */}
                  <circle cx="22" cy="39" r="7" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
                  <circle cx="22" cy="39" r="3" fill="#94A3B8" />
                  <circle cx="72" cy="39" r="7" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
                  <circle cx="72" cy="39" r="3" fill="#94A3B8" />
                  </g>
                </g>
              </g>

              {/* VEHICLE 2: Mobil Dinas Patroli Dishub (Biru Dongker + Sirine Kuning Berkedip) */}
              <g transform="translate(0, 62)">
                <g className="animate-sijalan-vehicle-2">
                  <g className="animate-sijalan-bounce">
                  {/* Soft shadow */}
                  <ellipse cx="36" cy="38" rx="34" ry="3.5" fill="#0F172A" opacity="0.35" />
                  {/* Blinking amber Dishub beacon on roof */}
                  <circle cx="34" cy="4" r="6" fill="#FBBF24" opacity="0.35" className="animate-sijalan-beacon" />
                  <rect x="30" y="2" width="8" height="4.5" rx="2" fill="#F59E0B" stroke="#0B2A4A" strokeWidth="1.2" />
                  {/* Cabin */}
                  <path
                    d="M16 17 L24 7 H46 L56 17 Z"
                    fill="#FFFFFF"
                    stroke="#0B2A4A"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  {/* Windows */}
                  <path d="M25.5 9.5 H34 V16 H19.5 Z" fill="#BAE6FD" />
                  <path d="M36.5 9.5 H45 L52 16 H36.5 Z" fill="#7DD3FC" />
                  {/* Car lower body */}
                  <rect x="5" y="16.5" width="64" height="16.5" rx="5.5" fill="#0B2A4A" stroke="#0B2A4A" strokeWidth="2" />
                  {/* Bright sky-blue + yellow patrol stripe */}
                  <rect x="7" y="22.5" width="60" height="4" fill="#4FB6F8" />
                  <rect x="26" y="22.5" width="18" height="4" fill="#FBBF24" />
                  {/* Headlight & beam */}
                  <circle cx="68" cy="24" r="2.6" fill="#FEF08A" />
                  <polygon points="70,22 86,18 86,29 70,26" fill="#FEF08A" opacity="0.26" />
                  {/* Wheels */}
                  <circle cx="20" cy="33" r="6.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
                  <circle cx="20" cy="33" r="2.8" fill="#CBD5E1" />
                  <circle cx="54" cy="33" r="6.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
                  <circle cx="54" cy="33" r="2.8" fill="#CBD5E1" />
                  </g>
                </g>
              </g>

              {/* VEHICLE 3: Mobil Operasional TSPK / Keselamatan (Toska Putih + Roda Gigi) */}
              <g transform="translate(0, 60)">
                <g className="animate-sijalan-vehicle-3">
                  <g className="animate-sijalan-bounce">
                  {/* Soft shadow */}
                  <ellipse cx="38" cy="40" rx="35" ry="3.5" fill="#0F172A" opacity="0.35" />
                  {/* Roof rack */}
                  <rect x="14" y="5" width="32" height="3" rx="1.5" fill="#0F766E" />
                  {/* Van body */}
                  <path
                    d="M8 12 C8 9 10.5 7 14 7 H52 C56 7 59 9.5 62 15 L69 20 C72 21.5 73 24 73 27 V32 C73 34 71.5 35 69.5 35 H11 C9 35 8 33.5 8 31.5 Z"
                    fill="#FFFFFF"
                    stroke="#0B2A4A"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  {/* Teal lower band */}
                  <path
                    d="M9 24 H72 V31.5 C72 33 71 34 69.5 34 H11 C9.5 34 9 33 9 31.5 Z"
                    fill="#2BB8B5"
                  />
                  {/* Safety stripe */}
                  <rect x="10" y="23" width="61" height="3" fill="#F6B744" />
                  {/* Front & side windows */}
                  <rect x="14" y="11" width="16" height="9" rx="2" fill="#CCFBF1" />
                  <rect x="33" y="11" width="14" height="9" rx="2" fill="#CCFBF1" />
                  <path d="M50 11 H55 L60 20 H50 Z" fill="#99F6E4" />
                  {/* Headlight */}
                  <circle cx="71.5" cy="27" r="2.5" fill="#FEF08A" />
                  <polygon points="73,25 88,21 88,32 73,29" fill="#FEF08A" opacity="0.25" />
                  {/* Wheels */}
                  <circle cx="22" cy="35" r="6.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
                  <circle cx="22" cy="35" r="2.8" fill="#CBD5E1" />
                  <circle cx="57" cy="35" r="6.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
                  <circle cx="57" cy="35" r="2.8" fill="#CBD5E1" />
                  </g>
                </g>
              </g>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};
