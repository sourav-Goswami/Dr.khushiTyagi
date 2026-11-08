import { useEffect, useState } from 'react';
import type { GarlandKind } from './looks';

const MARIGOLD = ['#f59e0b', '#f97316', '#fbbf24', '#ea580c'];
const BUNTING = ['#e84393', '#f39c12', '#00a8ff', '#2ed573', '#a55eea', '#ff6b6b'];
const TRICOLOUR = ['#ff9933', '#ffffff', '#138808'];
const LIGHTS = ['#ffd36e', '#ff7f50', '#7ee2ff', '#a3ff9b', '#ff8fd1'];

/** A point on the swag between x0 and x1 that sags `dip` pixels in the middle. */
function along(x0: number, x1: number, top: number, dip: number, t: number) {
  const cx = (x0 + x1) / 2;
  const cy = top + dip * 2;
  const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1;
  const y = (1 - t) ** 2 * top + 2 * (1 - t) * t * cy + t ** 2 * top;
  return [x, y] as const;
}

function useWidth() {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return width;
}

/**
 * Decoration strung across the top of the screen: a marigold toran, fairy lights, bunting, tricolour flags or
 * hanging lanterns. It never takes a click.
 */
export function Garland({ kind, colours, still = false, width: fixed }: { kind: GarlandKind; colours?: string[]; still?: boolean; width?: number }) {
  const screen = useWidth();
  const width = fixed ?? screen;
  const span = width < 640 ? 110 : 160;
  const count = Math.max(2, Math.ceil(width / span));
  const step = width / count;
  const swags = Array.from({ length: count }, (_, i) => [i * step, (i + 1) * step] as const);
  const dip = kind === 'bunting' || kind === 'tricolour' ? 6 : 8;
  const animate = (name: string, i: number, duration = 4) =>
    still ? undefined : `${name} ${duration + (i % 3) * 0.7}s ease-in-out ${-(i * 0.37)}s infinite alternate`;

  return (
    <svg width={width} height={72} viewBox={`0 0 ${width} 72`} className="block overflow-visible" aria-hidden>
      <defs>
        <radialGradient id="festive-bulb">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="festive-lantern" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffcf70" />
          <stop offset="1" stopColor="#e2572b" />
        </linearGradient>
      </defs>
      {swags.map(([x0, x1], i) => {
        const wire = `M${x0},2 Q${(x0 + x1) / 2},${2 + dip * 2} ${x1},2`;
        return (
          <g key={i} style={{ transformOrigin: `${(x0 + x1) / 2}px 0px`, animation: animate('festive-sway', i) }}>
            {kind === 'marigold' && (
              <>
                {Array.from({ length: 12 }, (_, b) => {
                  const [x, y] = along(x0, x1, 3, dip, (b + 0.5) / 12);
                  return <circle key={b} cx={x} cy={y} r={5.2} fill={(colours ?? MARIGOLD)[b % 4] ?? MARIGOLD[b % 4]} stroke="#b45309" strokeOpacity="0.25" />;
                })}
                {/* Mango leaves where two swags meet; everything stays above the navigation bar. */}
                <path d={`M${x0},4 q-7,5 -3,13 q7,-4 3,-13`} fill="#3f8f3a" />
                <path d={`M${x0},4 q7,5 3,13 q-7,-4 -3,-13`} fill="#4fa04a" />
              </>
            )}
            {kind === 'lights' && (
              <>
                <path d={wire} fill="none" stroke="#2c1e12" strokeOpacity="0.55" strokeWidth="1.2" />
                {Array.from({ length: 8 }, (_, b) => {
                  const [x, y] = along(x0, x1, 2, dip, (b + 0.5) / 8);
                  const colour = (colours ?? LIGHTS)[(b + i) % (colours ?? LIGHTS).length];
                  return (
                    <g key={b} style={{ animation: animate('festive-twinkle', b + i, 1.4) }}>
                      <circle cx={x} cy={y + 5} r={9} fill={colour} opacity="0.35" />
                      <ellipse cx={x} cy={y + 5} rx={3.2} ry={4.4} fill={colour} />
                      <circle cx={x - 1} cy={y + 3.5} r={1.2} fill="url(#festive-bulb)" />
                    </g>
                  );
                })}
              </>
            )}
            {(kind === 'bunting' || kind === 'tricolour') && (
              <>
                <path d={wire} fill="none" stroke="#2c1e12" strokeOpacity="0.45" strokeWidth="1" />
                {Array.from({ length: 6 }, (_, b) => {
                  const [x, y] = along(x0, x1, 2, dip, (b + 0.5) / 6);
                  const palette = kind === 'tricolour' ? TRICOLOUR : (colours ?? BUNTING);
                  const colour = palette[(b + (kind === 'tricolour' ? 0 : i)) % palette.length];
                  return (
                    <path
                      key={b}
                      d={`M${x - 7},${y} L${x + 7},${y} L${x},${y + 14} Z`}
                      fill={colour}
                      stroke={colour === '#ffffff' ? '#d0d0d0' : 'none'}
                      strokeWidth="0.8"
                    />
                  );
                })}
              </>
            )}
            {kind === 'lanterns' && (
              <>
                <path d={wire} fill="none" stroke="#2c1e12" strokeOpacity="0.5" strokeWidth="1" />
                {i % 2 === 1 && (
                  <g style={{ transformOrigin: `${x0}px 2px`, animation: animate('festive-sway', i + 1, 3) }}>
                    <line x1={x0} y1={2} x2={x0} y2={6} stroke="#2c1e12" strokeOpacity="0.5" />
                    <circle cx={x0} cy={14} r={13} fill="#ffcf70" opacity="0.22" />
                    <path d={`M${x0 - 5},8 h10 q3,6 0,12 h-10 q-3,-6 0,-12 z`} fill="url(#festive-lantern)" />
                    <rect x={x0 - 4} y={6} width={8} height={2.5} rx={1} fill="#7c4a12" />
                    <rect x={x0 - 4} y={19.5} width={8} height={2} rx={1} fill="#7c4a12" />
                  </g>
                )}
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
