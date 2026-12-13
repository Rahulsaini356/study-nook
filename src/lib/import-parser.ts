import { isValidISODate } from './date-utils';

export interface ParsedLectureRow {
  chapter_name: string;
  lecture_number: string;
  part: string;
  title: string;
  topic: string;
  duration_minutes: number | null;
  duration_label: string;
  scheduled_date: string | null;
  lecture_schedule_day: number | null;
  notes: string;
}

function parseDurationMinutes(label: string): number | null {
  if (!label) return null;
  const trimmed = label.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  let total = 0;
  let matched = false;
  const hrMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)/);
  if (hrMatch) {
    total += Math.round(Number(hrMatch[1]) * 60);
    matched = true;
  }
  const minMatch = trimmed.match(/(\d+)\s*(?:m|min|mins|minute|minutes)/);
  if (minMatch) {
    total += Number(minMatch[1]);
    matched = true;
  }
  const colonMatch = trimmed.match(/^(\d+):(\d{1,2})$/);
  if (!matched && colonMatch) {
    total = Number(colonMatch[1]) * 60 + Number(colonMatch[2]);
    matched = true;
  }
  return matched && total > 0 ? total : null;
}

/**
 * Parses pasted schedule lines (pipe-delimited, tab-delimited, or CSV-style)
 * preserving verbatim lecture numbers, parts, titles, chapters, durations, and dates.
 * Leaves any missing fields blank rather than inventing values.
 *
 * Supported column layouts when delimited with | or \t or ,:
 * - 1 col: Title
 * - 2 cols: Lecture No | Title
 * - 3 cols: Lecture No | Part | Title
 * - 4 cols: Lecture No | Part | Title | Chapter
 * - 5 cols: Lecture No | Part | Title | Chapter | Duration
 * - 6+ cols: Lecture No | Part | Title | Chapter | Duration | Scheduled Date (YYYY-MM-DD) | Notes
 */
export function parseBulkLectureLines(rawText: string): ParsedLectureRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: ParsedLectureRow[] = [];

  for (const line of lines) {
    let cells: string[];
    if (line.includes('\t')) {
      cells = line.split('\t').map((c) => c.trim());
    } else if (line.includes('|')) {
      cells = line.split('|').map((c) => c.trim());
    } else if (line.includes(',')) {
      cells = line.split(',').map((c) => c.trim());
    } else {
      cells = [line];
    }

    // Skip obvious header line
    const joinedLower = cells.join(' ').toLowerCase();
    if (
      rows.length === 0 &&
      (joinedLower.includes('lecture no') || joinedLower.includes('lecture number')) &&
      joinedLower.includes('title')
    ) {
      continue;
    }

    if (cells.length === 1) {
      rows.push({
        lecture_number: '',
        part: '',
        title: cells[0],
        chapter_name: '',
        topic: '',
        duration_label: '',
        duration_minutes: null,
        scheduled_date: null,
        lecture_schedule_day: null,
        notes: '',
      });
      continue;
    }

    if (cells.length === 2) {
      rows.push({
        lecture_number: cells[0],
        part: '',
        title: cells[1],
        chapter_name: '',
        topic: '',
        duration_label: '',
        duration_minutes: null,
        scheduled_date: null,
        lecture_schedule_day: null,
        notes: '',
      });
      continue;
    }

    const [lecNo = '', part = '', title = '', chapter = '', dur = '', dateOrDay = '', notes = ''] =
      cells;
    const cleanedDate = isValidISODate(dateOrDay) ? dateOrDay : null;
    const cleanedDay =
      !cleanedDate && /^\d+$/.test(dateOrDay) ? Number(dateOrDay) : null;

    rows.push({
      lecture_number: lecNo,
      part,
      title,
      chapter_name: chapter,
      topic: '',
      duration_label: dur,
      duration_minutes: parseDurationMinutes(dur),
      scheduled_date: cleanedDate,
      lecture_schedule_day: cleanedDay,
      notes,
    });
  }

  return rows;
}
