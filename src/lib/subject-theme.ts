import type { SubjectColorKey } from '@/types/study-nook';

export interface SubjectTheme {
  label: string;
  bgSoft: string;
  bgCard: string;
  bgBadge: string;
  border: string;
  text: string;
  textMuted: string;
  dot: string;
  progressBar: string;
  progressTrack: string;
  ring: string;
}

export const SUBJECT_THEMES: Record<SubjectColorKey, SubjectTheme> = {
  lavender: {
    label: 'Lavender',
    bgSoft: 'bg-[#EDE3FA]',
    bgCard: 'bg-[#F3EDFC]',
    bgBadge: 'bg-[#DFD0F8] text-[#3B2366] border border-[#C3AAE9]',
    border: 'border-[#BFA9E4]',
    text: 'text-[#2F1B54]',
    textMuted: 'text-[#523A7D]',
    dot: 'bg-[#7C56BE]',
    progressBar: 'bg-[#7C56BE]',
    progressTrack: 'bg-[#DDD0F4]',
    ring: 'focus:ring-[#8D68CC]',
  },
  blush: {
    label: 'Blush Pink',
    bgSoft: 'bg-[#FCE4EC]',
    bgCard: 'bg-[#FDF0F4]',
    bgBadge: 'bg-[#F7CEDB] text-[#6E1F39] border border-[#E5A3B8]',
    border: 'border-[#E3A8BB]',
    text: 'text-[#5A172D]',
    textMuted: 'text-[#7D314B]',
    dot: 'bg-[#C95479]',
    progressBar: 'bg-[#C95479]',
    progressTrack: 'bg-[#F5D2DE]',
    ring: 'focus:ring-[#D16B8C]',
  },
  sage: {
    label: 'Sage Green',
    bgSoft: 'bg-[#E3EFE3]',
    bgCard: 'bg-[#ECF5EC]',
    bgBadge: 'bg-[#CCE3CA] text-[#1D4224] border border-[#9CC399]',
    border: 'border-[#9EC29B]',
    text: 'text-[#17361D]',
    textMuted: 'text-[#315B38]',
    dot: 'bg-[#4E8956]',
    progressBar: 'bg-[#4E8956]',
    progressTrack: 'bg-[#CFE3CD]',
    ring: 'focus:ring-[#629E6A]',
  },
};

export function getSubjectTheme(colorKey?: SubjectColorKey | null): SubjectTheme {
  if (!colorKey || !(colorKey in SUBJECT_THEMES)) {
    return SUBJECT_THEMES.lavender;
  }
  return SUBJECT_THEMES[colorKey];
}
