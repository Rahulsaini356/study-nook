'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { SubjectColorKey } from '@/types/study-nook';

export function FloatingDiarySparkles({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Top-right 4-point sparkle */}
      <motion.svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        className="absolute right-6 top-4 text-[#B84A6E]/55"
        animate={{ y: [0, -4, 0], opacity: [0.45, 0.9, 0.45], scale: [0.94, 1.06, 0.94] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M12 2L13.9 8.8L20.5 10.5L13.9 12.2L12 19L10.1 12.2L3.5 10.5L10.1 8.8L12 2Z"
          fill="currentColor"
        />
      </motion.svg>

      {/* Tiny 5-petal blossom */}
      <motion.svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        className="absolute right-20 top-10 text-[#7C56BE]/45"
        animate={{ y: [0, 3, 0], rotate: [0, 12, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="12" cy="7" r="3" fill="currentColor" />
        <circle cx="16.8" cy="10.5" r="3" fill="currentColor" />
        <circle cx="15" cy="16" r="3" fill="currentColor" />
        <circle cx="9" cy="16" r="3" fill="currentColor" />
        <circle cx="7.2" cy="10.5" r="3" fill="currentColor" />
        <circle cx="12" cy="12" r="2.2" fill="#F5EDE4" />
      </motion.svg>

      {/* Tiny star */}
      <motion.svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        className="absolute left-6 bottom-3 text-[#4E8956]/45"
        animate={{ opacity: [0.35, 0.8, 0.35], scale: [0.9, 1.1, 0.9] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      >
        <path
          d="M12 3L14.3 9.2L20.8 9.6L15.7 13.7L17.4 20.1L12 16.5L6.6 20.1L8.3 13.7L3.2 9.6L9.7 9.2L12 3Z"
          fill="currentColor"
        />
      </motion.svg>
    </div>
  );
}

export function WelcomeStationeryIllustration() {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="hidden sm:flex items-center justify-center shrink-0"
    >
      <svg
        width="108"
        height="88"
        viewBox="0 0 120 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Soft desk halo */}
        <ellipse cx="60" cy="80" rx="48" ry="8" fill="#EFE3D7" />

        {/* Open diary pages */}
        <rect x="18" y="26" width="66" height="48" rx="6" fill="#FFFFFF" stroke="#B84A6E" strokeWidth="1.6" />
        <line x1="51" y1="26" x2="51" y2="74" stroke="#D8C7B9" strokeWidth="1.5" />
        {/* Diary ruled lines */}
        <line x1="25" y1="36" x2="44" y2="36" stroke="#DFD0F8" strokeWidth="2" strokeLinecap="round" />
        <line x1="25" y1="43" x2="42" y2="43" stroke="#E2D4C8" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="25" y1="50" x2="45" y2="50" stroke="#E2D4C8" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="25" y1="57" x2="39" y2="57" stroke="#CCE3CA" strokeWidth="2" strokeLinecap="round" />

        <line x1="58" y1="36" x2="77" y2="36" stroke="#F7CEDB" strokeWidth="2" strokeLinecap="round" />
        <line x1="58" y1="43" x2="75" y2="43" stroke="#E2D4C8" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="58" y1="50" x2="78" y2="50" stroke="#E2D4C8" strokeWidth="1.6" strokeLinecap="round" />
        {/* Tiny heart on page */}
        <path
          d="M66 61.5C66 61.5 61.5 58.5 61.5 55.8C61.5 54.4 62.6 53.3 63.9 53.3C64.8 53.3 65.6 53.8 66 54.5C66.4 53.8 67.2 53.3 68.1 53.3C69.4 53.3 70.5 54.4 70.5 55.8C70.5 58.5 66 61.5 66 61.5Z"
          fill="#F7CEDB"
          stroke="#B84A6E"
          strokeWidth="1.1"
        />

        {/* Blush bookmark ribbon */}
        <path d="M51 24H57V38L54 35L51 38V24Z" fill="#B84A6E" />

        {/* Fountain pen resting diagonally */}
        <g transform="rotate(-18 92 48)">
          <rect x="86" y="18" width="6" height="40" rx="3" fill="#DFD0F8" stroke="#7C56BE" strokeWidth="1.4" />
          <path d="M86 56L89 65L92 56H86Z" fill="#FFFFFF" stroke="#7C56BE" strokeWidth="1.3" />
          <circle cx="89" cy="59.5" r="0.9" fill="#7C56BE" />
        </g>

        {/* Warm teacup */}
        <rect x="84" y="54" width="22" height="19" rx="7" fill="#CCE3CA" stroke="#4E8956" strokeWidth="1.5" />
        <path d="M106 58C110 58 111 66 106 67" stroke="#4E8956" strokeWidth="1.5" strokeLinecap="round" />
        <motion.path
          d="M91 49C91 46 93 45 92 42"
          stroke="#685A54"
          strokeWidth="1.3"
          strokeLinecap="round"
          animate={{ y: [0, -2.5, 0], opacity: [0.35, 0.85, 0.35] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M98 48C98 45 100 44 99 41"
          stroke="#685A54"
          strokeWidth="1.3"
          strokeLinecap="round"
          animate={{ y: [0, -3, 0], opacity: [0.3, 0.8, 0.3] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
        />

        {/* Tiny floating sparkle */}
        <motion.path
          d="M14 18L15.2 21.5L18.5 22.7L15.2 23.9L14 27.4L12.8 23.9L9.5 22.7L12.8 21.5L14 18Z"
          fill="#B84A6E"
          animate={{ scale: [0.85, 1.15, 0.85], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    </motion.div>
  );
}

export function SubjectIllustration({
  colorKey,
  size = 28,
}: {
  colorKey?: SubjectColorKey | null;
  size?: number;
}) {
  if (colorKey === 'blush') {
    // Law: Ribbon scroll & quill accent
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="24" height="24" rx="8" fill="#FCE8EE" stroke="#E3A8BB" />
        <rect x="10" y="9" width="12" height="14" rx="2.5" fill="#FFFFFF" stroke="#B84A6E" strokeWidth="1.3" />
        <line x1="13" y1="13.5" x2="19" y2="13.5" stroke="#B84A6E" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="13" y1="17" x2="18" y2="17" stroke="#E3A8BB" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="21" cy="21" r="2.2" fill="#F7CEDB" stroke="#B84A6E" strokeWidth="1.1" />
      </svg>
    );
  }
  if (colorKey === 'sage') {
    // Direct Tax: Neat folio & botanical leaf
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="24" height="24" rx="8" fill="#ECF5EC" stroke="#9EC29B" />
        <rect x="9.5" y="9.5" width="13" height="13" rx="3" fill="#FFFFFF" stroke="#4E8956" strokeWidth="1.3" />
        <path
          d="M12.5 19C13 14.5 16.5 12.5 19.5 12.5C19.5 16 17 19 12.5 19Z"
          fill="#CCE3CA"
          stroke="#4E8956"
          strokeWidth="1.2"
        />
      </svg>
    );
  }
  // Advanced Accounting (Lavender): Open ledger book
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="24" height="24" rx="8" fill="#F3EDFC" stroke="#BFA9E4" />
      <rect x="9" y="10" width="14" height="12" rx="2" fill="#FFFFFF" stroke="#7C56BE" strokeWidth="1.3" />
      <line x1="16" y1="10" x2="16" y2="22" stroke="#BFA9E4" strokeWidth="1.2" />
      <line x1="11.5" y1="14" x2="14" y2="14" stroke="#7C56BE" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="18" y1="14" x2="20.5" y2="14" stroke="#7C56BE" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="11.5" y1="17.5" x2="14" y2="17.5" stroke="#BFA9E4" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="18" y1="17.5" x2="20.5" y2="17.5" stroke="#BFA9E4" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyDiaryIllustration() {
  return (
    <svg width="64" height="54" viewBox="0 0 72 60" fill="none" aria-hidden="true">
      <ellipse cx="36" cy="52" rx="24" ry="4.5" fill="#EFE3D7" />
      <rect x="14" y="16" width="32" height="32" rx="5" fill="#FFFFFF" stroke="#C8B4A4" strokeWidth="1.5" />
      <path d="M22 16H27V25L24.5 23L22 25V16Z" fill="#F7CEDB" stroke="#B84A6E" strokeWidth="1.1" />
      <line x1="21" y1="30" x2="39" y2="30" stroke="#DFD0F8" strokeWidth="2" strokeLinecap="round" />
      <line x1="21" y1="36" x2="35" y2="36" stroke="#E2D4C8" strokeWidth="1.6" strokeLinecap="round" />
      {/* Tiny blossom beside book */}
      <circle cx="53" cy="39" r="3" fill="#F7CEDB" />
      <circle cx="57" cy="42" r="3" fill="#F7CEDB" />
      <circle cx="54" cy="46" r="3" fill="#F7CEDB" />
      <circle cx="49" cy="44" r="3" fill="#F7CEDB" />
      <circle cx="53" cy="42.5" r="2" fill="#B84A6E" />
      {/* Sparkle */}
      <path
        d="M54 14L55.2 17.2L58.4 18.4L55.2 19.6L54 22.8L52.8 19.6L49.6 18.4L52.8 17.2L54 14Z"
        fill="#7C56BE"
      />
    </svg>
  );
}

export function BlossomGlyph({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="6.5" r="3.1" fill={active ? '#F7CEDB' : '#EFE3D7'} stroke={active ? '#B84A6E' : '#C8B4A4'} strokeWidth="1.2" />
      <circle cx="17.2" cy="10.3" r="3.1" fill={active ? '#DFD0F8' : '#EFE3D7'} stroke={active ? '#7C56BE' : '#C8B4A4'} strokeWidth="1.2" />
      <circle cx="15.2" cy="16.4" r="3.1" fill={active ? '#CCE3CA' : '#EFE3D7'} stroke={active ? '#4E8956' : '#C8B4A4'} strokeWidth="1.2" />
      <circle cx="8.8" cy="16.4" r="3.1" fill={active ? '#DFD0F8' : '#EFE3D7'} stroke={active ? '#7C56BE' : '#C8B4A4'} strokeWidth="1.2" />
      <circle cx="6.8" cy="10.3" r="3.1" fill={active ? '#F7CEDB' : '#EFE3D7'} stroke={active ? '#B84A6E' : '#C8B4A4'} strokeWidth="1.2" />
      <circle cx="12" cy="12" r="2.6" fill={active ? '#B84A6E' : '#FFFFFF'} stroke={active ? '#B84A6E' : '#C8B4A4'} strokeWidth="1.2" />
    </svg>
  );
}
