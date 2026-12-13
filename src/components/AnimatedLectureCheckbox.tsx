'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const BURST_PARTICLES = [
  { x: -16, y: -18, char: '✦', color: '#B84A6E', delay: 0 },
  { x: 16, y: -16, char: '✿', color: '#7C56BE', delay: 0.04 },
  { x: -20, y: 2, char: '♡', color: '#C95479', delay: 0.06 },
  { x: 19, y: 4, char: '✦', color: '#4E8956', delay: 0.03 },
  { x: 0, y: -23, char: '★', color: '#B84A6E', delay: 0.02 },
];

export function AnimatedLectureCheckbox({
  checked,
  onToggle,
  ariaLabel = 'Toggle lecture completion',
}: {
  checked: boolean;
  onToggle: () => void;
  ariaLabel?: string;
}) {
  const [celebrating, setCelebrating] = useState(false);

  function handleClick() {
    if (!checked) {
      setCelebrating(true);
      window.setTimeout(() => setCelebrating(false), 750);
    }
    onToggle();
  }

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      <motion.button
        type="button"
        onClick={handleClick}
        aria-label={ariaLabel}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.88 }}
        animate={checked ? { scale: [1, 1.18, 1] } : { scale: 1 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className={`relative mt-0.5 min-h-[30px] min-w-[30px] rounded-full border-2 flex items-center justify-center transition-colors ${
          checked
            ? 'bg-[#4E8956] border-[#4E8956] text-white shadow-xs'
            : 'bg-white border-[#C8B4A4] text-transparent hover:border-[#B84A6E]'
        }`}
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <motion.path
            d="M3.5 8.5L6.5 11.5L12.5 5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{
              pathLength: checked ? 1 : 0,
              opacity: checked ? 1 : 0,
            }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
          />
        </svg>
      </motion.button>

      {/* Tiny celebratory burst when lecture is completed */}
      <AnimatePresence>
        {celebrating ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            {BURST_PARTICLES.map((p, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.5 }}
                animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.15 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.62, delay: p.delay, ease: 'easeOut' }}
                className="absolute text-[11px] font-bold select-none"
                style={{ color: p.color }}
              >
                {p.char}
              </motion.span>
            ))}
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
