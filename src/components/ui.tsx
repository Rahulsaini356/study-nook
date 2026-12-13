'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { getSubjectTheme } from '@/lib/subject-theme';
import type { Subject } from '@/types/study-nook';
import { EmptyDiaryIllustration } from './DiaryMotifs';

export function DiaryCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`diary-card p-4 sm:p-5 ${className}`}>{children}</div>;
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
      <div>
        <h2 className="font-diary text-2xl sm:text-[1.85rem] font-semibold tracking-tight text-[#1F1917]">
          {title}
        </h2>
        {subtitle ? (
          <p className="text-sm text-[#4F433F] mt-0.5 leading-relaxed">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function SubjectBadge({
  subject,
  size = 'sm',
}: {
  subject?: Subject | null;
  size?: 'xs' | 'sm';
}) {
  if (!subject) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-[#EFE3D7] border border-[#CDB9A8] text-[#423834] font-medium ${
          size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#685A54]" />
        Combined
      </span>
    );
  }
  const theme = getSubjectTheme(subject.color_key);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${theme.bgBadge} ${
        size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
      {subject.name}
    </span>
  );
}

export function ProgressBar({
  value,
  max,
  colorClass = 'bg-[#C95479]',
  trackClass = 'bg-[#F3EAE2]',
  heightClass = 'h-2.5',
}: {
  value: number;
  max: number;
  colorClass?: string;
  trackClass?: string;
  heightClass?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      className={`w-full overflow-hidden rounded-full ${trackClass} ${heightClass}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={`h-full rounded-full ${colorClass}`}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-[#FFFDFB] border border-dashed border-[#D8C7B9] py-6 px-5 text-center flex flex-col items-center justify-center">
      <div className="flex items-center justify-center mb-2">
        <EmptyDiaryIllustration />
        {icon ? (
          <span className="sr-only">{icon}</span>
        ) : null}
      </div>
      <h3 className="font-diary text-lg font-semibold text-[#1F1917]">{title}</h3>
      <p className="text-xs sm:text-sm text-[#524642] max-w-md mt-1 leading-relaxed">
        {description}
      </p>
      {action ? <div className="mt-3.5">{action}</div> : null}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F1917]/35 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className={`w-full ${maxWidth} max-h-[92dvh] overflow-y-auto bg-[#FFFFFF] border border-[#D8C7B9] rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 sm:p-6 safe-pb`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2D4C8]">
          <div>
            <h3 className="font-diary text-xl font-semibold text-[#1F1917]">{title}</h3>
            {subtitle ? <p className="text-xs text-[#524642] mt-0.5">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#524642] hover:bg-[#F5EDE4] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="pt-4">{children}</div>
      </motion.div>
    </motion.div>
  );
}

export function PrimaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#B84A6E] hover:bg-[#9E3A5B] active:scale-[0.98] text-white font-semibold text-sm px-4 py-2 shadow-xs transition-all disabled:opacity-50 disabled:pointer-events-none ${className}`}
    >
      {children}
    </button>
  );
}

export function SoftButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#EFE4DA] hover:bg-[#E4D3C4] active:scale-[0.98] border border-[#CBB7A6] text-[#2A211E] font-semibold text-sm px-3.5 py-2 transition-all disabled:opacity-50 disabled:pointer-events-none ${className}`}
    >
      {children}
    </button>
  );
}
