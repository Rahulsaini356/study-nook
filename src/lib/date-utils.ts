import type { Lecture } from '@/types/study-nook';

export const DEFAULT_CALENDAR_START_DATE = '2026-11-16';
export const DEFAULT_EXAM_DATE = '2027-09-01';

const MS_PER_DAY = 86_400_000;

export function isValidISODate(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function isoToUtcMs(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function utcMsToIso(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, deltaDays: number): string {
  return utcMsToIso(isoToUtcMs(iso) + deltaDays * MS_PER_DAY);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  return Math.round((isoToUtcMs(toISO) - isoToUtcMs(fromISO)) / MS_PER_DAY);
}

/** 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
export function getDayOfWeek(iso: string): number {
  return new Date(isoToUtcMs(iso)).getUTCDay();
}

export function isSunday(iso: string): boolean {
  return getDayOfWeek(iso) === 0;
}

export function getWeekdayName(iso: string, short = false): string {
  const namesFull = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  const namesShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dow = getDayOfWeek(iso);
  return short ? namesShort[dow] : namesFull[dow];
}

/**
 * SYSTEM 1: Calendar Day
 * - Starts on 16 November 2026 (Day 1).
 * - Counts every calendar date, including Sundays.
 * - Returns null for dates strictly before calendarStartISO.
 */
export function getCalendarDayNumber(
  dateISO: string,
  calendarStartISO: string = DEFAULT_CALENDAR_START_DATE
): number | null {
  if (!isValidISODate(dateISO) || !isValidISODate(calendarStartISO)) return null;
  const diff = diffDaysISO(calendarStartISO, dateISO);
  if (diff < 0) return null;
  return diff + 1;
}

/**
 * SYSTEM 2: Lecture Schedule Day (per subject)
 * - Monday to Saturday only.
 * - Sunday NEVER increments the lecture schedule number (returns null on Sundays).
 * - Each subject maintains its own independent sequence starting from its scheduleStartISO.
 */
export function getLectureScheduleDayNumber(
  dateISO: string,
  subjectStartISO: string = DEFAULT_CALENDAR_START_DATE
): number | null {
  if (!isValidISODate(dateISO) || !isValidISODate(subjectStartISO)) return null;
  if (dateISO < subjectStartISO) return null;
  if (isSunday(dateISO)) return null;

  let count = 0;
  let cursor = isoToUtcMs(subjectStartISO);
  const end = isoToUtcMs(dateISO);
  while (cursor <= end) {
    if (new Date(cursor).getUTCDay() !== 0) {
      count += 1;
    }
    cursor += MS_PER_DAY;
  }
  return count;
}

/**
 * Maps a subject's Lecture Schedule Day number (1, 2, 3...) to its Mon-Sat calendar date.
 * Sunday is always skipped.
 */
export function getDateForLectureScheduleDay(
  subjectStartISO: string,
  targetScheduleDay: number
): string | null {
  if (!isValidISODate(subjectStartISO) || targetScheduleDay < 1) return null;
  let count = 0;
  let cursor = isoToUtcMs(subjectStartISO);
  while (count < targetScheduleDay) {
    if (new Date(cursor).getUTCDay() !== 0) {
      count += 1;
      if (count === targetScheduleDay) {
        return utcMsToIso(cursor);
      }
    }
    cursor += MS_PER_DAY;
  }
  return null;
}

/**
 * Computes Monday (start of week) for any dateISO.
 */
export function getWeekStartMondayISO(dateISO: string): string {
  const dow = getDayOfWeek(dateISO); // 0=Sun, 1=Mon, ...
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  return addDaysISO(dateISO, offsetToMonday);
}

export function getWeekEndSundayISO(weekStartMondayISO: string): string {
  return addDaysISO(weekStartMondayISO, 6);
}

export function formatReadableDate(
  iso: string | null | undefined,
  options?: { includeWeekday?: boolean; shortMonth?: boolean }
): string {
  if (!isValidISODate(iso)) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: options?.includeWeekday ? 'short' : undefined,
    day: 'numeric',
    month: options?.shortMonth ? 'short' : 'long',
    year: 'numeric',
  }).format(dt);
}

export function formatShortDate(iso: string | null | undefined): string {
  return formatReadableDate(iso, { shortMonth: true });
}

export function getMonthGridDates(year: number, monthIndex0: number): string[] {
  // Monday-first 6x7 (or 5x7) calendar grid
  const firstDay = new Date(Date.UTC(year, monthIndex0, 1));
  const firstDow = firstDay.getUTCDay(); // 0=Sun, 1=Mon
  const leadingDays = firstDow === 0 ? 6 : firstDow - 1;
  const startMs = firstDay.getTime() - leadingDays * MS_PER_DAY;

  const daysInMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
  const totalCells = leadingDays + daysInMonth > 35 ? 42 : 35;

  const dates: string[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    dates.push(utcMsToIso(startMs + i * MS_PER_DAY));
  }
  return dates;
}

/**
 * Automatic Backlog Identification:
 * A lecture is a backlog if its scheduled_date is strictly before todayISO
 * and its status is still 'pending' or 'in_progress'.
 * Preserves original scheduled dates and never shifts future lectures.
 */
export function isLectureBacklog(lecture: Lecture, todayISO: string): boolean {
  if (!lecture.scheduled_date) return false;
  if (lecture.status === 'completed' || lecture.status === 'skipped') return false;
  return lecture.scheduled_date < todayISO;
}

export function getBacklogDaysOverdue(lecture: Lecture, todayISO: string): number {
  if (!lecture.scheduled_date) return 0;
  return Math.max(0, diffDaysISO(lecture.scheduled_date, todayISO));
}

export function formatMinutesToDuration(totalMinutes: number | null | undefined): string {
  if (!totalMinutes || totalMinutes <= 0) return '—';
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}
