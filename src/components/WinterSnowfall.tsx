'use client';

import React from 'react';

interface FlakeSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  char: '❄' | '✦' | '•';
  color: string;
}

// Deterministic positions/timings so SSR and client hydration always match cleanly
const SNOWFLAKES: FlakeSpec[] = [
  { left: '4%', size: 13, duration: '14s', delay: '-2s', opacity: 0.45, char: '❄', color: '#B84A6E' },
  { left: '11%', size: 8, duration: '11s', delay: '-7s', opacity: 0.38, char: '•', color: '#7C56BE' },
  { left: '18%', size: 15, duration: '17s', delay: '-4s', opacity: 0.4, char: '❄', color: '#7C56BE' },
  { left: '25%', size: 10, duration: '13s', delay: '-9s', opacity: 0.42, char: '✦', color: '#B84A6E' },
  { left: '33%', size: 14, duration: '16s', delay: '-1s', opacity: 0.35, char: '❄', color: '#4E8956' },
  { left: '41%', size: 9, duration: '12s', delay: '-6s', opacity: 0.4, char: '•', color: '#B84A6E' },
  { left: '49%', size: 16, duration: '19s', delay: '-11s', opacity: 0.36, char: '❄', color: '#7C56BE' },
  { left: '57%', size: 10, duration: '13.5s', delay: '-3s', opacity: 0.45, char: '✦', color: '#B84A6E' },
  { left: '64%', size: 14, duration: '15s', delay: '-8s', opacity: 0.38, char: '❄', color: '#4E8956' },
  { left: '72%', size: 8, duration: '11.5s', delay: '-5s', opacity: 0.42, char: '•', color: '#7C56BE' },
  { left: '79%', size: 15, duration: '18s', delay: '-12s', opacity: 0.4, char: '❄', color: '#B84A6E' },
  { left: '86%', size: 11, duration: '14.5s', delay: '-2.5s', opacity: 0.38, char: '✦', color: '#4E8956' },
  { left: '93%', size: 14, duration: '16.5s', delay: '-10s', opacity: 0.42, char: '❄', color: '#7C56BE' },
];

export function WinterSnowfall({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-20 overflow-hidden select-none"
    >
      {SNOWFLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="winter-flake absolute -top-6"
          style={{
            left: flake.left,
            fontSize: `${flake.size}px`,
            color: flake.color,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }}
        >
          {flake.char}
        </span>
      ))}
    </div>
  );
}
