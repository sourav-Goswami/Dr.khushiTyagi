import type { ReactNode } from 'react';
import type { FestivalLook, MotifKind } from './looks';

/** A small illustration for each festival, drawn in its colours: the greeting card's art and the admin card's badge. */
export function Motif({ look, size = 64, className }: { look: FestivalLook; size?: number; className?: string }) {
  const { hue, second, glow } = look;
  const art: Record<MotifKind, ReactNode> = {
    diya: (
      <>
        <ellipse cx="32" cy="20" rx="9" ry="13" fill={glow} opacity="0.35" />
        <path d="M32 8c5 7 6 11 0 17-6-6-5-10 0-17z" fill="#ffd36e" />
        <path d="M32 14c2.5 3.5 3 6 0 9-3-3-2.5-5.5 0-9z" fill="#fff4cc" />
        <path d="M10 32h44c-3 12-12 18-22 18S13 44 10 32z" fill={hue} />
        <path d="M10 32h44" stroke={second} strokeWidth="3" strokeLinecap="round" />
        <path d="M18 40h28" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
    hill: (
      <>
        <circle cx="46" cy="16" r="7" fill={glow} />
        <path d="M4 52 22 22l10 12 8-10 20 28z" fill={second} />
        <path d="M22 22l6 7-6 2-5-3z" fill="#fff" opacity="0.5" />
        <path d="M4 52h56" stroke={hue} strokeWidth="4" strokeLinecap="round" />
        {[14, 24, 34, 44].map((x) => (
          <circle key={x} cx={x} cy="56" r="3" fill={hue} />
        ))}
      </>
    ),
    coins: (
      <>
        {[
          [22, 40],
          [38, 44],
          [30, 30],
        ].map(([x, y], i) => (
          <g key={i}>
            <ellipse cx={x} cy={y} rx="12" ry="12" fill={hue} />
            <ellipse cx={x} cy={y} rx="8" ry="8" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" />
            <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
              ₹
            </text>
          </g>
        ))}
      </>
    ),
    sun: (
      <>
        {Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            x1="32"
            y1="30"
            x2={32 + Math.cos((i / 12) * Math.PI * 2) * 26}
            y2={30 + Math.sin((i / 12) * Math.PI * 2) * 26}
            stroke={glow}
            strokeWidth="3"
            strokeLinecap="round"
          />
        ))}
        <circle cx="32" cy="30" r="13" fill={hue} />
        <path d="M6 50c8-4 14 4 26 0s18-4 26 0" stroke={second} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M6 57c8-4 14 4 26 0s18-4 26 0" stroke={second} strokeOpacity="0.6" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    ),
    tree: (
      <>
        <path d="M32 6 14 30h8L10 46h44L42 30h8z" fill={second} />
        <rect x="28" y="46" width="8" height="10" rx="2" fill="#7c4a12" />
        <path d="M32 2l2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4z" fill={glow} />
        {[
          [24, 26],
          [38, 34],
          [26, 40],
          [40, 22],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill={hue} />
        ))}
      </>
    ),
    burst: (
      <>
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={32 + Math.cos(a) * 8}
              y1={28 + Math.sin(a) * 8}
              x2={32 + Math.cos(a) * 24}
              y2={28 + Math.sin(a) * 24}
              stroke={i % 2 ? hue : second}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          );
        })}
        <circle cx="32" cy="28" r="4" fill={glow} />
        <path d="M32 54v-8" stroke={hue} strokeWidth="2" strokeLinecap="round" />
      </>
    ),
    bonfire: (
      <>
        <path d="M32 8c10 12 14 20 6 32 8-4 10-10 8-16 8 10 8 22-14 26-22-4-20-18-12-28 0 8 4 12 8 12-6-10-4-18 4-26z" fill={hue} />
        <path d="M32 26c5 6 6 12 0 18-6-6-4-12 0-18z" fill={glow} />
        <path d="M14 54l36-8M14 46l36 8" stroke="#7c4a12" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
    kite: (
      <>
        <path d="M32 6 50 26 32 46 14 26z" fill={hue} />
        <path d="M32 6 50 26H32z" fill={second} />
        <path d="M32 6v40M14 26h36" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" />
        <path d="M32 46c-4 4 4 6 0 10s4 6 0 8" stroke={second} strokeWidth="2" fill="none" />
      </>
    ),
    flag: (
      <>
        <line x1="12" y1="6" x2="12" y2="60" stroke="#7c4a12" strokeWidth="3" strokeLinecap="round" />
        <rect x="13" y="8" width="40" height="10" fill="#ff9933" />
        <rect x="13" y="18" width="40" height="10" fill="#ffffff" stroke="#e5e5e5" strokeWidth="0.5" />
        <rect x="13" y="28" width="40" height="10" fill="#138808" />
        <circle cx="33" cy="23" r="3.6" fill="none" stroke="#000080" strokeWidth="1" />
        <circle cx="33" cy="23" r="0.8" fill="#000080" />
      </>
    ),
    lotus: (
      <>
        <path d="M32 12c7 8 7 20 0 30-7-10-7-22 0-30z" fill={hue} />
        <path d="M32 42C22 38 14 30 12 20c10 2 17 10 20 22z" fill={second} opacity="0.9" />
        <path d="M32 42c10-4 18-12 20-22-10 2-17 10-20 22z" fill={second} opacity="0.9" />
        <path d="M12 48c10 4 30 4 40 0" stroke={glow} strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    ),
    moon: (
      <>
        <path d="M40 10a20 20 0 1 0 14 34A16 16 0 0 1 40 10z" fill={glow} />
        {[
          [14, 14],
          [52, 50],
          [20, 50],
        ].map(([x, y]) => (
          <path key={`${x}${y}`} d={`M${x} ${y - 4}l1 3 3 1-3 1-1 3-1-3-3-1 3-1z`} fill={hue} />
        ))}
      </>
    ),
    splash: (
      <>
        {[hue, second, glow, '#2ed573'].map((c, i) => (
          <circle key={c} cx={[22, 40, 30, 44][i]} cy={[24, 22, 40, 42][i]} r={[13, 11, 12, 8][i]} fill={c} opacity="0.85" />
        ))}
        {[
          [10, 10],
          [54, 12],
          [52, 56],
          [12, 52],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" fill={[hue, second, glow, hue][i]} />
        ))}
      </>
    ),
    crescent: (
      <>
        <path d="M36 8a22 22 0 1 0 16 38A18 18 0 0 1 36 8z" fill={glow} />
        <path d="M46 16l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill={second} />
        <line x1="20" y1="2" x2="20" y2="14" stroke={second} strokeWidth="1.5" />
        <path d="M14 14h12l-2 12h-8z" fill={hue} />
      </>
    ),
    wheat: (
      <>
        {[-10, 0, 10].map((dx) => (
          <g key={dx} transform={`rotate(${dx * 1.4} 32 58)`}>
            <line x1="32" y1="58" x2="32" y2="10" stroke={second} strokeWidth="2" />
            {[14, 22, 30, 38].map((y) => (
              <g key={y}>
                <ellipse cx="28" cy={y} rx="3" ry="6" transform={`rotate(-25 28 ${y})`} fill={hue} />
                <ellipse cx="36" cy={y} rx="3" ry="6" transform={`rotate(25 36 ${y})`} fill={hue} />
              </g>
            ))}
          </g>
        ))}
      </>
    ),
    rakhi: (
      <>
        <path d="M2 32h60" stroke={second} strokeWidth="3" />
        {Array.from({ length: 10 }, (_, i) => (
          <ellipse
            key={i}
            cx={32 + Math.cos((i / 10) * Math.PI * 2) * 13}
            cy={32 + Math.sin((i / 10) * Math.PI * 2) * 13}
            rx="6"
            ry="3.5"
            transform={`rotate(${(i / 10) * 360} ${32 + Math.cos((i / 10) * Math.PI * 2) * 13} ${32 + Math.sin((i / 10) * Math.PI * 2) * 13})`}
            fill={hue}
          />
        ))}
        <circle cx="32" cy="32" r="8" fill={glow} />
        <circle cx="32" cy="32" r="3.5" fill={second} />
      </>
    ),
    flute: (
      <>
        <rect x="6" y="40" width="52" height="7" rx="3.5" transform="rotate(-20 32 43)" fill={hue} />
        {[16, 24, 32, 40].map((x) => (
          <circle key={x} cx={x} cy={52 - (x - 6) * 0.36} r="1.4" fill="#2c1e12" />
        ))}
        <path d="M44 6c8 6 10 16 4 24-2-8-6-12-14-14 4-2 8-4 10-10z" fill={second} />
        <ellipse cx="44" cy="20" rx="4" ry="5" fill={glow} />
        <circle cx="44" cy="20" r="2" fill="#1f3b8c" />
      </>
    ),
    flower: (
      <>
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={i} cx="32" cy="14" rx="5" ry="11" fill={i % 2 ? hue : second} transform={`rotate(${i * 30} 32 32)`} />
        ))}
        <circle cx="32" cy="32" r="9" fill={glow} />
        <circle cx="32" cy="32" r="4" fill={hue} />
      </>
    ),
    modak: (
      <>
        <path d="M32 8c-4 8-18 20-18 32 0 8 8 14 18 14s18-6 18-14c0-12-14-24-18-32z" fill="#fff4dc" />
        {[-12, -6, 0, 6, 12].map((dx) => (
          <path key={dx} d={`M32 10q${dx} 20 ${dx * 1.2} 42`} stroke={hue} strokeOpacity="0.5" fill="none" strokeWidth="1.5" />
        ))}
        <path d="M10 56h44" stroke={second} strokeWidth="4" strokeLinecap="round" />
      </>
    ),
    dandiya: (
      <>
        <rect x="29" y="4" width="6" height="56" rx="3" fill={hue} transform="rotate(30 32 32)" />
        <rect x="29" y="4" width="6" height="56" rx="3" fill={second} transform="rotate(-30 32 32)" />
        {[0, 1, 2].map((i) => (
          <rect key={i} x="29" y={14 + i * 14} width="6" height="3" fill={glow} transform="rotate(30 32 32)" />
        ))}
        <circle cx="32" cy="32" r="4" fill={glow} />
      </>
    ),
    bow: (
      <>
        <path d="M18 6c18 10 18 42 0 52" stroke={hue} strokeWidth="4" fill="none" strokeLinecap="round" />
        <line x1="18" y1="6" x2="18" y2="58" stroke={second} strokeWidth="1.5" />
        <line x1="12" y1="32" x2="58" y2="32" stroke={second} strokeWidth="2.5" />
        <path d="M58 32l-8-5v10z" fill={glow} />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      {art[look.motif]}
    </svg>
  );
}
