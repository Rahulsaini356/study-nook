import type { NavSectionId, StudyNookDatabase, Subject } from '@/types/study-nook';
import {
  addDaysISO,
  formatShortDate,
  getWeekStartMondayISO,
  isLectureBacklog,
  isSunday,
} from './date-utils';

export type NotificationCategory =
  | 'class'
  | 'schedule_update'
  | 'backlog'
  | 'weekly_task'
  | 'doubt'
  | 'upcoming';

export interface StudyNotification {
  key: string;
  category: NotificationCategory;
  priority: 'high' | 'normal';
  title: string;
  body: string;
  timeHHMM: string | null; // e.g. "07:45", "19:00", "20:00"
  timeLabel: string | null;
  subject: Subject | null;
  targetSection: NavSectionId;
  targetDate?: string;
  isDismissed: boolean;
}

/**
 * Parses class/session time strings like:
 * - "Time: 08:00" -> "08:00"
 * - "Time: 07:45" -> "07:45"
 * - "7 PM (Evening)" -> "19:00"
 * - "8 PM (Evening)" -> "20:00"
 */
export function parseTimeToHHMM(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const match24 = raw.match(/\b(\d{1,2}):(\d{2})\b/);
  if (match24) {
    const h = Number(match24[1]);
    const m = Number(match24[2]);
    const isPm = /\bpm\b/i.test(raw);
    const isAm = /\bam\b/i.test(raw);
    let hour24 = h;
    if (isPm && h < 12) hour24 = h + 12;
    if (isAm && h === 12) hour24 = 0;
    if (hour24 >= 0 && hour24 <= 23 && m >= 0 && m <= 59) {
      return `${String(hour24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }
  const matchAmPm = raw.match(/\b(\d{1,2})\s*(AM|PM)\b/i);
  if (matchAmPm) {
    let h = Number(matchAmPm[1]);
    const ampm = matchAmPm[2].toUpperCase();
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    if (h >= 0 && h <= 23) {
      return `${String(h).padStart(2, '0')}:00`;
    }
  }
  return null;
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function buildStudyNotifications(
  db: StudyNookDatabase,
  todayISO: string
): StudyNotification[] {
  const prefs = db.settings.notifications;
  const dismissedSet = new Set(prefs.dismissed_keys ?? []);
  const subjectsById = new Map(db.subjects.map((s) => [s.id, s]));
  const items: StudyNotification[] = [];
  const tomorrowISO = addDaysISO(todayISO, 1);

  // 1. Today's Schedule Updates (Tests, Doubt Sessions, QB Discussions, Holiday Notices)
  if (prefs.notify_updates) {
    const todaysUpdates = db.schedule_updates.filter(
      (u) => u.event_date === todayISO && u.status !== 'cancelled' && u.status !== 'completed'
    );
    for (const upd of todaysUpdates) {
      const subj = upd.subject_id ? subjectsById.get(upd.subject_id) ?? null : null;
      const key = `${todayISO}::update::${upd.id}`;
      const hhmm = parseTimeToHHMM(upd.start_time);
      const isNoClass = upd.title.toLowerCase().includes('no class');
      items.push({
        key,
        category: 'schedule_update',
        priority: isNoClass ? 'normal' : 'high',
        title: isNoClass ? `Schedule Notice: ${upd.title}` : `Today: ${upd.title}`,
        body: [
          subj?.name ?? 'Combined',
          upd.start_time || (upd.update_type === 'sunday_test' ? 'Sunday Test' : ''),
          upd.duration_label,
          upd.notes,
        ]
          .filter(Boolean)
          .join(' • '),
        timeHHMM: hhmm,
        timeLabel: upd.start_time || null,
        subject: subj,
        targetSection: 'schedule-updates',
        targetDate: todayISO,
        isDismissed: dismissedSet.has(key),
      });
    }
  }

  // 2. Today's Pending Classes (Accounts, Law, Direct Tax)
  if (prefs.notify_classes) {
    const todaysClasses = db.lectures
      .filter((l) => l.scheduled_date === todayISO && l.status !== 'completed' && l.status !== 'skipped')
      .sort((a, b) => a.sequence_order - b.sequence_order);

    for (const lec of todaysClasses) {
      const subj = subjectsById.get(lec.subject_id) ?? null;
      const key = `${todayISO}::class::${lec.id}`;
      const hhmm = parseTimeToHHMM(lec.notes);
      const timeTag = hhmm ? `Starts ${hhmm}` : null;
      items.push({
        key,
        category: 'class',
        priority: 'high',
        title: `${subj?.short_name ?? 'Class'}: ${lec.title || `Lecture ${lec.lecture_number}`}`,
        body: [
          lec.chapter_name,
          lec.lecture_number ? `Lec ${lec.lecture_number}` : '',
          lec.duration_label,
          timeTag,
        ]
          .filter(Boolean)
          .join(' • '),
        timeHHMM: hhmm,
        timeLabel: timeTag,
        subject: subj,
        targetSection: 'day-planner',
        targetDate: todayISO,
        isDismissed: dismissedSet.has(key),
      });
    }
  }

  // 3. Active Backlogs Alert
  if (prefs.notify_backlogs) {
    const activeBacklogs = db.lectures.filter((l) => isLectureBacklog(l, todayISO));
    if (activeBacklogs.length > 0) {
      const countsBySubj = db.subjects
        .map((s) => {
          const n = activeBacklogs.filter((b) => b.subject_id === s.id).length;
          return n > 0 ? `${s.short_name}: ${n}` : null;
        })
        .filter(Boolean)
        .join(' | ');
      const key = `${todayISO}::backlog::count-${activeBacklogs.length}`;
      items.push({
        key,
        category: 'backlog',
        priority: 'high',
        title: `${activeBacklogs.length} Pending Backlog Lecture(s)`,
        body: `${countsBySubj}. Completing backlogs preserves original scheduled dates.`,
        timeHHMM: null,
        timeLabel: 'Action needed',
        subject: null,
        targetSection: 'backlogs',
        isDismissed: dismissedSet.has(key),
      });
    }
  }

  // 4. Tomorrow's Classes & Tests Preview
  if (prefs.notify_classes || prefs.notify_updates) {
    const tmrClasses = db.lectures.filter(
      (l) => l.scheduled_date === tomorrowISO && l.status !== 'completed' && l.status !== 'skipped'
    );
    const tmrUpdates = db.schedule_updates.filter(
      (u) => u.event_date === tomorrowISO && u.status === 'upcoming'
    );
    if (tmrClasses.length > 0 || tmrUpdates.length > 0) {
      const key = `${todayISO}::tomorrow::${tomorrowISO}-${tmrClasses.length}-${tmrUpdates.length}`;
      const parts: string[] = [];
      if (tmrClasses.length > 0) parts.push(`${tmrClasses.length} class(es)`);
      if (tmrUpdates.length > 0) parts.push(`${tmrUpdates.length} test/session update(s)`);
      items.push({
        key,
        category: 'upcoming',
        priority: 'normal',
        title: `Tomorrow (${formatShortDate(tomorrowISO)}): ${parts.join(' & ')}`,
        body: isSunday(tomorrowISO)
          ? 'Sunday schedule — check Schedule Updates for tests or extra classes.'
          : 'Tap to preview tomorrow’s classes in the Day-Wise Planner.',
        timeHHMM: null,
        timeLabel: 'Tomorrow',
        subject: null,
        targetSection: 'day-planner',
        targetDate: tomorrowISO,
        isDismissed: dismissedSet.has(key),
      });
    }
  }

  // 5. Current Week Incomplete Tasks & Open Doubts
  if (prefs.notify_tasks_doubts) {
    const weekStart = getWeekStartMondayISO(todayISO);
    const pendingTasks = db.weekly_tasks.filter(
      (t) => t.week_start_date === weekStart && !t.is_completed
    );
    if (pendingTasks.length > 0) {
      const key = `${todayISO}::weekly::${weekStart}-${pendingTasks.length}`;
      items.push({
        key,
        category: 'weekly_task',
        priority: 'normal',
        title: `${pendingTasks.length} Weekly Goal(s) Remaining`,
        body: `Top task: ${pendingTasks[0].title}`,
        timeHHMM: null,
        timeLabel: 'This week',
        subject: pendingTasks[0].subject_id
          ? subjectsById.get(pendingTasks[0].subject_id) ?? null
          : null,
        targetSection: 'weekly-tasks',
        isDismissed: dismissedSet.has(key),
      });
    }

    const openDoubts = db.doubts.filter((d) => d.status !== 'resolved');
    if (openDoubts.length > 0) {
      const highCount = openDoubts.filter((d) => d.priority === 'high').length;
      const key = `${todayISO}::doubts::${openDoubts.length}-${highCount}`;
      items.push({
        key,
        category: 'doubt',
        priority: highCount > 0 ? 'high' : 'normal',
        title: `${openDoubts.length} Unresolved Doubt(s)`,
        body: highCount > 0 ? `${highCount} marked high priority.` : 'Review in Doubts & Questions.',
        timeHHMM: null,
        timeLabel: 'Doubts',
        subject: null,
        targetSection: 'doubts',
        isDismissed: dismissedSet.has(key),
      });
    }
  }

  return items;
}

export function playSoftReminderChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25]; // C5 -> E5 gentle two-tone chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.38);
    });
  } catch {
    // Audio playback blocked by browser autoplay policy — safe to ignore
  }
}
