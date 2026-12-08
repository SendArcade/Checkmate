"use client";

import { useMemo } from "react";

/** Deterministic identicon avatar from a Solana address (no external deps). */
export function Identicon({
  address,
  size = 32,
  className = "",
}: {
  address: string;
  size?: number;
  className?: string;
}) {
  const cells = useMemo(() => {
    // hash the address into a 5x5 symmetric grid
    let h = 2166136261;
    for (let i = 0; i < address.length; i++) {
      h ^= address.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const grid: boolean[] = [];
    for (let i = 0; i < 15; i++) {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      h >>>= 0;
      grid.push((h >> (i % 32)) % 2 === 1 || i < 2);
    }
    const hue = h % 360;
    return { grid, hue };
  }, [address]);

  const cell = size / 5;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={`rounded-full ${className}`}
      aria-label={`Avatar for ${address}`}
    >
      <rect width={size} height={size} fill={`hsl(${cells.hue} 45% 25%)`} />
      {cells.grid.slice(0, 15).map((on, i) => {
        if (!on) return null;
        const col = i % 5;
        const row = Math.floor(i / 5);
        const mirroredCol = 4 - col;
        return (
          <g key={i}>
            <rect x={col * cell} y={row * cell} width={cell} height={cell} fill={`hsl(${cells.hue} 70% 60%)`} />
            {mirroredCol !== col && (
              <rect x={mirroredCol * cell} y={row * cell} width={cell} height={cell} fill={`hsl(${cells.hue} 70% 60%)`} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
