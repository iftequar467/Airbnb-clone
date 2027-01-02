import { useId } from 'react';

const SIZE_MAP = {
  sm: { box: 'h-7 w-7', text: 'text-base' },
  md: { box: 'h-9 w-9', text: 'text-[19px]' },
  lg: { box: 'h-12 w-12', text: 'text-2xl' },
};

export function StayNestMark({ className = 'h-9 w-9' }) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const bgId = `sn-bg-${safeId}`;
  const glowId = `sn-glow-${safeId}`;

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0 drop-shadow-[0_3px_10px_rgba(255,56,92,0.28)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6B5A" />
          <stop offset="52%" stopColor="#F02E5E" />
          <stop offset="100%" stopColor="#B81054" />
        </linearGradient>
        <radialGradient
          id={glowId}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(20 22) rotate(90) scale(10)"
        >
          <stop offset="0%" stopColor="#FFF5CC" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#FFF5CC" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="40" height="40" rx="12" fill={`url(#${bgId})`} />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="11.25"
        stroke="white"
        strokeOpacity="0.24"
        strokeWidth="1.2"
      />
      <circle cx="20" cy="22" r="10" fill={`url(#${glowId})`} />

      {/* Sanctuary gable roof */}
      <path
        d="M9.2 17.6L18.4 9.6C19.32 8.8 20.68 8.8 21.6 9.6L30.8 17.6"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Rounded nest-home walls */}
      <path
        d="M12.6 15.2V21.5C12.6 25.5 15.9 28.1 20 28.1C24.1 28.1 27.4 25.5 27.4 21.5V15.2"
        stroke="#FFFFFF"
        strokeWidth="2.7"
        strokeLinecap="round"
      />

      {/* Warm sunlit arched portal */}
      <path
        d="M17.1 25.1V21.1A2.9 2.9 0 0 1 22.9 21.1V25.1A0.85 0.85 0 0 1 22.05 25.95H17.95A0.85 0.85 0 0 1 17.1 25.1Z"
        fill="#FFE6B8"
      />

      {/* Woven nest cradle */}
      <path
        d="M12.2 31C15.9 33.4 24.1 33.4 27.8 31"
        stroke="#FFD7A3"
        strokeWidth="2.05"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function BrandLogo({
  size = 'md',
  showText = true,
  tone = 'light',
  className = '',
  wordmarkClassName = '',
}) {
  const dimensions = SIZE_MAP[size] || SIZE_MAP.md;

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="inline-flex transition-transform duration-300 ease-out group-hover:-rotate-3 group-hover:scale-105">
        <StayNestMark className={dimensions.box} />
      </span>
      {showText && (
        <span
          className={`${dimensions.text} leading-none font-extrabold tracking-[-0.04em] select-none ${wordmarkClassName}`}
        >
          <span className={tone === 'dark' ? 'text-white' : 'text-neutral-900'}>stay</span>
          <span className="bg-gradient-to-r from-[#FF5B6E] to-[#FF2E63] bg-clip-text text-transparent">
            nest
          </span>
        </span>
      )}
    </span>
  );
}
