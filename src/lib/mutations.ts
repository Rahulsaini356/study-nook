import type { StudyAction } from '@/types/actions';
import type {
  Chapter,
  DailyLog,
  Doubt,
  Lecture,
  ScheduleUpdate,
  StudyNookDatabase,
  StudyNote,
  WeeklyTask,
} from '@/types/study-nook';
import {
  computeGroupedSubjectSchedule,
  getDateForLectureScheduleDay,
  getLectureScheduleDayNumber,
  getLocalTodayISO,
  isValidISODate,
} from './date-utils';
import {
  createDefaultDatabase,
  DEFAULT_NOTIFICATION_SETTINGS,
} from './default-data';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function applyStudyAction(
  currentDb: StudyNookDatabase,
  action: StudyAction
): StudyNookDatabase {
  const now = new Date().toISOString();
  const todayISO = getLocalTodayISO();
  const db: StudyNookDatabase = {
    settings: {
      ...currentDb.settings,
      notifications: {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        ...(currentDb.settings.notifications ?? {}),
        dismissed_keys: [
          ...(currentDb.settings.notifications?.dismissed_keys ?? []),
        ],
      },
    },
    subjects: currentDb.subjects.map((s) => ({ ...s })),
    chapters: currentDb.chapters.map((c) => ({ ...c })),
    lectures: currentDb.lectures.map((l) => ({ ...l })),
    weekly_tasks: currentDb.weekly_tasks.map((t) => ({ ...t })),
    schedule_updates: currentDb.schedule_updates.map((u) => ({ ...u })),
    daily_logs: currentDb.daily_logs.map((d) => ({ ...d })),
    notes: currentDb.notes.map((n) => ({ ...n, tags: [...n.tags] })),
    doubts: currentDb.doubts.map((d) => ({ ...d })),
  };

  switch (action.type) {
    case 'update_settings': {
      const p = action.payload;
      if (p.exam_date && !isValidISODate(p.exam_date)) {
        throw new ValidationError('Invalid exam date format.');
      }
      if (p.calendar_start_date && !isValidISODate(p.calendar_start_date)) {
        throw new ValidationError('Invalid calendar start date format.');
      }
      if (
        p.daily_study_goal_hours !== undefined &&
        (Number.isNaN(p.daily_study_goal_hours) || p.daily_study_goal_hours < 0 || p.daily_study_goal_hours > 24)
      ) {
        throw new ValidationError('Daily study goal hours must be between 0 and 24.');
      }
      db.settings = {
        ...db.settings,
        student_name:
          p.student_name !== undefined
            ? p.student_name.trim() || 'CA Intermediate Aspirant'
            : db.settings.student_name,
        exam_name:
          p.exam_name !== undefined
            ? p.exam_name.trim() || 'CA Intermediate — September 2027'
            : db.settings.exam_name,
        exam_date: p.exam_date ?? db.settings.exam_date,
        calendar_start_date: p.calendar_start_date ?? db.settings.calendar_start_date,
        daily_study_goal_hours:
          p.daily_study_goal_hours ?? db.settings.daily_study_goal_hours,
        notifications: p.notifications
          ? {
              ...db.settings.notifications,
              ...p.notifications,
              dismissed_keys:
                p.notifications.dismissed_keys ??
                db.settings.notifications.dismissed_keys,
            }
          : db.settings.notifications,
        updated_at: now,
      };
      return db;
    }

    case 'dismiss_notifications': {
      if (action.clear_all) {
        db.settings = {
          ...db.settings,
          notifications: {
            ...db.settings.notifications,
            dismissed_keys: [],
          },
          updated_at: now,
        };
        return db;
      }
      const nextKeys = Array.from(
        new Set([
          ...db.settings.notifications.dismissed_keys,
          ...action.keys,
        ])
      ).slice(-200);
      db.settings = {
        ...db.settings,
        notifications: {
          ...db.settings.notifications,
          dismissed_keys: nextKeys,
        },
        updated_at: now,
      };
      return db;
    }

    case 'update_subject': {
      const idx = db.subjects.findIndex((s) => s.id === action.id);
      if (idx === -1) throw new ValidationError('Subject not found.');
      const p = action.payload;
      if (p.schedule_start_date && !isValidISODate(p.schedule_start_date)) {
        throw new ValidationError('Invalid schedule start date.');
      }
      db.subjects[idx] = {
        ...db.subjects[idx],
        name: p.name !== undefined ? p.name.trim() || db.subjects[idx].name : db.subjects[idx].name,
        short_name:
          p.short_name !== undefined
            ? p.short_name.trim() || db.subjects[idx].short_name
            : db.subjects[idx].short_name,
        schedule_start_date: p.schedule_start_date ?? db.subjects[idx].schedule_start_date,
        faculty: p.faculty !== undefined ? p.faculty : db.subjects[idx].faculty,
        notes: p.notes !== undefined ? p.notes : db.subjects[idx].notes,
      };
      return db;
    }

    case 'upsert_chapter': {
      const p = action.payload;
      if (!p.name || !p.name.trim()) {
        throw new ValidationError('Chapter name is required.');
      }
      const subject = db.subjects.find((s) => s.id === p.subject_id);
      if (!subject) throw new ValidationError('Selected subject not found.');

      const existingIdx = p.id ? db.chapters.findIndex((c) => c.id === p.id) : -1;
      if (existingIdx >= 0) {
        const existing = db.chapters[existingIdx];
        db.chapters[existingIdx] = {
          ...existing,
          subject_id: p.subject_id,
          chapter_number: p.chapter_number ?? existing.chapter_number,
          name: p.name.trim(),
          target_lectures:
            p.target_lectures !== undefined ? p.target_lectures : existing.target_lectures,
          status: p.status ?? existing.status,
          notes: p.notes ?? existing.notes,
          sort_order: p.sort_order ?? existing.sort_order,
          updated_at: now,
        };
      } else {
        const subjectChapters = db.chapters.filter((c) => c.subject_id === p.subject_id);
        const nextOrder =
          subjectChapters.reduce((max, c) => Math.max(max, c.sort_order), 0) + 1;
        const created: Chapter = {
          id: p.id || makeId('chap'),
          subject_id: p.subject_id,
          chapter_number: p.chapter_number ?? '',
          name: p.name.trim(),
          target_lectures: p.target_lectures ?? null,
          status: p.status ?? 'not_started',
          notes: p.notes ?? '',
          sort_order: p.sort_order ?? nextOrder,
          created_at: now,
          updated_at: now,
        };
        db.chapters.push(created);
      }
      return db;
    }

    case 'delete_chapter': {
      db.chapters = db.chapters.filter((c) => c.id !== action.id);
      db.lectures = db.lectures.map((l) =>
        l.chapter_id === action.id ? { ...l, chapter_id: null, updated_at: now } : l
      );
      return db;
    }

    case 'upsert_lecture': {
      const p = action.payload;
      const subject = db.subjects.find((s) => s.id === p.subject_id);
      if (!subject) throw new ValidationError('Selected subject not found.');

      let scheduledDate = p.scheduled_date ?? null;
      let scheduleDay = p.lecture_schedule_day ?? null;

      if (scheduledDate) {
        if (!isValidISODate(scheduledDate)) {
          throw new ValidationError('Invalid scheduled date format.');
        }
        // Returns null on Sundays so Sunday classes never increment Mon-Sat Lecture Schedule Day
        scheduleDay = getLectureScheduleDayNumber(scheduledDate, subject.schedule_start_date);
      } else if (scheduleDay !== null && scheduleDay !== undefined && scheduleDay >= 1) {
        scheduledDate = getDateForLectureScheduleDay(subject.schedule_start_date, scheduleDay);
      }

      const linkedChapter = p.chapter_id
        ? db.chapters.find((c) => c.id === p.chapter_id) ?? null
        : null;

      const existingIdx = p.id ? db.lectures.findIndex((l) => l.id === p.id) : -1;
      if (existingIdx >= 0) {
        const existing = db.lectures[existingIdx];
        const nextScheduledDate =
          p.scheduled_date !== undefined || p.lecture_schedule_day !== undefined
            ? scheduledDate
            : existing.scheduled_date;
        const nextScheduleDay =
          p.scheduled_date !== undefined || p.lecture_schedule_day !== undefined
            ? scheduleDay
            : existing.lecture_schedule_day;
        const nextStatus = p.status ?? existing.status;

        db.lectures[existingIdx] = {
          ...existing,
          subject_id: p.subject_id,
          chapter_id: p.chapter_id !== undefined ? p.chapter_id : existing.chapter_id,
          chapter_name:
            p.chapter_name !== undefined
              ? p.chapter_name
              : linkedChapter?.name ?? existing.chapter_name,
          lecture_number: p.lecture_number ?? existing.lecture_number,
          part: p.part ?? existing.part,
          title: p.title ?? existing.title,
          topic: p.topic ?? existing.topic,
          duration_minutes:
            p.duration_minutes !== undefined ? p.duration_minutes : existing.duration_minutes,
          duration_label: p.duration_label ?? existing.duration_label,
          sequence_order: p.sequence_order ?? existing.sequence_order,
          lecture_schedule_day: nextScheduleDay,
          scheduled_date: nextScheduledDate,
          original_scheduled_date: existing.original_scheduled_date ?? nextScheduledDate,
          status: nextStatus,
          completed_date:
            nextStatus === 'completed'
              ? p.completed_date ?? existing.completed_date ?? todayISO
              : p.completed_date !== undefined
                ? p.completed_date
                : null,
          revision_count: p.revision_count ?? existing.revision_count,
          notes: p.notes ?? existing.notes,
          updated_at: now,
        };
      } else {
        const subjectLectures = db.lectures.filter((l) => l.subject_id === p.subject_id);
        const nextSeq =
          subjectLectures.reduce((max, l) => Math.max(max, l.sequence_order), 0) + 1;
        const status = p.status ?? 'pending';
        const created: Lecture = {
          id: p.id || makeId('lec'),
          subject_id: p.subject_id,
          chapter_id: p.chapter_id ?? null,
          chapter_name: p.chapter_name ?? linkedChapter?.name ?? '',
          lecture_number: p.lecture_number ?? '',
          part: p.part ?? '',
          title: p.title ?? '',
          topic: p.topic ?? '',
          duration_minutes: p.duration_minutes ?? null,
          duration_label: p.duration_label ?? '',
          sequence_order: p.sequence_order ?? nextSeq,
          lecture_schedule_day: scheduleDay,
          scheduled_date: scheduledDate,
          original_scheduled_date: scheduledDate,
          status,
          completed_date: status === 'completed' ? p.completed_date ?? todayISO : null,
          revision_count: p.revision_count ?? 0,
          notes: p.notes ?? '',
          created_at: now,
          updated_at: now,
        };
        db.lectures.push(created);
      }
      return db;
    }

    case 'bulk_import_lectures': {
      const { subject_id, auto_schedule, start_from_day, rows } = action.payload;
      const subject = db.subjects.find((s) => s.id === subject_id);
      if (!subject) throw new ValidationError('Selected subject not found.');
      if (!rows || rows.length === 0) {
        throw new ValidationError('Please provide at least one lecture row to import.');
      }

      const existingForSubject = db.lectures.filter((l) => l.subject_id === subject_id);
      let nextSeq = existingForSubject.reduce((max, l) => Math.max(max, l.sequence_order), 0);
      let nextDay =
        start_from_day && start_from_day >= 1
          ? start_from_day
          : existingForSubject.reduce((max, l) => Math.max(max, l.lecture_schedule_day ?? 0), 0) +
            1;
      const importedDayByLecNum = new Map<string, { dayNum: number; dateISO: string | null }>();
      for (const existing of existingForSubject) {
        const key = existing.lecture_number.trim().toLowerCase();
        if (key && existing.scheduled_date && !importedDayByLecNum.has(key)) {
          importedDayByLecNum.set(key, {
            dayNum:
              existing.lecture_schedule_day ??
              getLectureScheduleDayNumber(existing.scheduled_date, subject.schedule_start_date) ??
              1,
            dateISO: existing.scheduled_date,
          });
        }
      }

      for (const row of rows) {
        nextSeq += 1;
        let schedDate: string | null = null;
        let schedDay: number | null = row.lecture_schedule_day ?? null;
        const rowNumKey = (row.lecture_number ?? '').trim().toLowerCase();

        if (row.scheduled_date && isValidISODate(row.scheduled_date)) {
          schedDate = row.scheduled_date;
          schedDay = getLectureScheduleDayNumber(schedDate, subject.schedule_start_date);
        } else if (schedDay !== null && schedDay >= 1) {
          schedDate = getDateForLectureScheduleDay(subject.schedule_start_date, schedDay);
        } else if (auto_schedule) {
          const existingSlot = rowNumKey ? importedDayByLecNum.get(rowNumKey) : undefined;
          if (existingSlot) {
            schedDay = existingSlot.dayNum;
            schedDate = existingSlot.dateISO;
          } else {
            schedDay = nextDay;
            schedDate = getDateForLectureScheduleDay(subject.schedule_start_date, schedDay);
            nextDay += 1;
            if (rowNumKey) {
              importedDayByLecNum.set(rowNumKey, { dayNum: schedDay, dateISO: schedDate });
            }
          }
        }

        const created: Lecture = {
          id: makeId('lec'),
          subject_id,
          chapter_id: null,
          chapter_name: row.chapter_name ?? '',
          lecture_number: row.lecture_number ?? '',
          part: row.part ?? '',
          title: row.title ?? '',
          topic: row.topic ?? '',
          duration_minutes: row.duration_minutes ?? null,
          duration_label: row.duration_label ?? '',
          sequence_order: nextSeq,
          lecture_schedule_day: schedDay,
          scheduled_date: schedDate,
          original_scheduled_date: schedDate,
          status: 'pending',
          completed_date: null,
          revision_count: 0,
          notes: row.notes ?? '',
          created_at: now,
          updated_at: now,
        };
        db.lectures.push(created);
      }
      return db;
    }

    case 'set_lecture_status': {
      // CRITICAL RULE: Preserve original scheduled dates when completing backlogs.
      // Never shift this lecture's scheduled_date or any future lecture's scheduled_date.
      const idx = db.lectures.findIndex((l) => l.id === action.id);
      if (idx === -1) throw new ValidationError('Lecture not found.');
      const existing = db.lectures[idx];
      db.lectures[idx] = {
        ...existing,
        status: action.status,
        completed_date:
          action.status === 'completed'
            ? action.completed_date ?? existing.completed_date ?? todayISO
            : null,
        updated_at: now,
      };
      return db;
    }

    case 'auto_schedule_subject': {
      const subject = db.subjects.find((s) => s.id === action.subject_id);
      if (!subject) throw new ValidationError('Subject not found.');
      const subjectLectures = db.lectures.filter((l) => l.subject_id === action.subject_id);
      const assignments = computeGroupedSubjectSchedule(
        subjectLectures,
        subject.schedule_start_date,
        action.only_unscheduled
      );

      db.lectures = db.lectures.map((lec) => {
        const assigned = assignments.get(lec.id);
        if (!assigned) return lec;
        return {
          ...lec,
          lecture_schedule_day: assigned.lecture_schedule_day,
          scheduled_date: assigned.scheduled_date,
          original_scheduled_date: assigned.original_scheduled_date,
          updated_at: now,
        };
      });
      return db;
    }

    case 'delete_lecture': {
      db.lectures = db.lectures.filter((l) => l.id !== action.id);
      return db;
    }

    case 'upsert_weekly_task': {
      const p = action.payload;
      if (!p.title || !p.title.trim()) {
        throw new ValidationError('Task title is required.');
      }
      if (!isValidISODate(p.week_start_date)) {
        throw new ValidationError('Invalid week start date.');
      }
      const existingIdx = p.id ? db.weekly_tasks.findIndex((t) => t.id === p.id) : -1;
      if (existingIdx >= 0) {
        const existing = db.weekly_tasks[existingIdx];
        const nextCompleted = p.is_completed ?? existing.is_completed;
        db.weekly_tasks[existingIdx] = {
          ...existing,
          subject_id: p.subject_id !== undefined ? p.subject_id : existing.subject_id,
          week_start_date: p.week_start_date,
          title: p.title.trim(),
          description: p.description ?? existing.description,
          priority: p.priority ?? existing.priority,
          is_completed: nextCompleted,
          completed_date: nextCompleted
            ? p.completed_date ?? existing.completed_date ?? todayISO
            : null,
          updated_at: now,
        };
      } else {
        const weekTasks = db.weekly_tasks.filter((t) => t.week_start_date === p.week_start_date);
        const nextOrder = weekTasks.reduce((max, t) => Math.max(max, t.sort_order), 0) + 1;
        const created: WeeklyTask = {
          id: p.id || makeId('wtask'),
          subject_id: p.subject_id ?? null,
          week_start_date: p.week_start_date,
          title: p.title.trim(),
          description: p.description ?? '',
          priority: p.priority ?? 'medium',
          is_completed: p.is_completed ?? false,
          completed_date: p.is_completed ? p.completed_date ?? todayISO : null,
          carried_from_week: p.carried_from_week ?? null,
          carry_forward_count: p.carry_forward_count ?? 0,
          sort_order: p.sort_order ?? nextOrder,
          created_at: now,
          updated_at: now,
        };
        db.weekly_tasks.push(created);
      }
      return db;
    }

    case 'toggle_weekly_task': {
      const idx = db.weekly_tasks.findIndex((t) => t.id === action.id);
      if (idx === -1) throw new ValidationError('Weekly task not found.');
      const existing = db.weekly_tasks[idx];
      db.weekly_tasks[idx] = {
        ...existing,
        is_completed: action.is_completed,
        completed_date: action.is_completed ? action.completed_date ?? todayISO : null,
        updated_at: now,
      };
      return db;
    }

    case 'carry_forward_weekly_tasks': {
      const { from_week_start, to_week_start } = action;
      if (!isValidISODate(from_week_start) || !isValidISODate(to_week_start)) {
        throw new ValidationError('Invalid week dates for carry-forward.');
      }
      if (from_week_start === to_week_start) {
        throw new ValidationError('Source and target weeks must be different.');
      }
      const pendingTasks = db.weekly_tasks.filter(
        (t) => t.week_start_date === from_week_start && !t.is_completed
      );
      const existingTargetTitles = new Set(
        db.weekly_tasks
          .filter((t) => t.week_start_date === to_week_start)
          .map((t) => `${t.title.toLowerCase()}::${t.subject_id ?? ''}`)
      );
      let nextOrder =
        db.weekly_tasks
          .filter((t) => t.week_start_date === to_week_start)
          .reduce((max, t) => Math.max(max, t.sort_order), 0) + 1;

      for (const task of pendingTasks) {
        const key = `${task.title.toLowerCase()}::${task.subject_id ?? ''}`;
        if (existingTargetTitles.has(key)) continue;
        db.weekly_tasks.push({
          id: makeId('wtask'),
          subject_id: task.subject_id,
          week_start_date: to_week_start,
          title: task.title,
          description: task.description,
          priority: task.priority,
          is_completed: false,
          completed_date: null,
          carried_from_week: from_week_start,
          carry_forward_count: task.carry_forward_count + 1,
          sort_order: nextOrder,
          created_at: now,
          updated_at: now,
        });
        nextOrder += 1;
      }
      return db;
    }

    case 'delete_weekly_task': {
      db.weekly_tasks = db.weekly_tasks.filter((t) => t.id !== action.id);
      return db;
    }

    case 'upsert_schedule_update': {
      const p = action.payload;
      if (!p.title || !p.title.trim()) {
        throw new ValidationError('Schedule update title is required.');
      }
      if (!isValidISODate(p.event_date)) {
        throw new ValidationError('Invalid event date.');
      }
      const existingIdx = p.id ? db.schedule_updates.findIndex((u) => u.id === p.id) : -1;
      if (existingIdx >= 0) {
        const existing = db.schedule_updates[existingIdx];
        db.schedule_updates[existingIdx] = {
          ...existing,
          subject_id: p.subject_id !== undefined ? p.subject_id : existing.subject_id,
          title: p.title.trim(),
          update_type: p.update_type ?? existing.update_type,
          event_date: p.event_date,
          start_time: p.start_time ?? existing.start_time,
          duration_label: p.duration_label ?? existing.duration_label,
          syllabus: p.syllabus ?? existing.syllabus,
          status: p.status ?? existing.status,
          score: p.score ?? existing.score,
          notes: p.notes ?? existing.notes,
          updated_at: now,
        };
      } else {
        const created: ScheduleUpdate = {
          id: p.id || makeId('supd'),
          subject_id: p.subject_id ?? null,
          title: p.title.trim(),
          update_type: p.update_type ?? 'sunday_test',
          event_date: p.event_date,
          start_time: p.start_time ?? '',
          duration_label: p.duration_label ?? '',
          syllabus: p.syllabus ?? '',
          status: p.status ?? 'upcoming',
          score: p.score ?? '',
          notes: p.notes ?? '',
          created_at: now,
          updated_at: now,
        };
        db.schedule_updates.push(created);
      }
      return db;
    }

    case 'delete_schedule_update': {
      db.schedule_updates = db.schedule_updates.filter((u) => u.id !== action.id);
      return db;
    }

    case 'upsert_daily_log': {
      const p = action.payload;
      if (!isValidISODate(p.log_date)) {
        throw new ValidationError('Invalid daily log date.');
      }
      const existingIdx = db.daily_logs.findIndex((d) => d.log_date === p.log_date);
      if (existingIdx >= 0) {
        const existing = db.daily_logs[existingIdx];
        db.daily_logs[existingIdx] = {
          ...existing,
          mood: p.mood ?? existing.mood,
          study_hours: p.study_hours !== undefined ? p.study_hours : existing.study_hours,
          plan_summary: p.plan_summary ?? existing.plan_summary,
          reflection: p.reflection ?? existing.reflection,
          updated_at: now,
        };
      } else {
        const created: DailyLog = {
          id: p.id || makeId('dlog'),
          log_date: p.log_date,
          mood: p.mood ?? '',
          study_hours: p.study_hours ?? null,
          plan_summary: p.plan_summary ?? '',
          reflection: p.reflection ?? '',
          created_at: now,
          updated_at: now,
        };
        db.daily_logs.push(created);
      }
      return db;
    }

    case 'upsert_note': {
      const p = action.payload;
      if (!p.title || !p.title.trim()) {
        throw new ValidationError('Note title is required.');
      }
      const existingIdx = p.id ? db.notes.findIndex((n) => n.id === p.id) : -1;
      if (existingIdx >= 0) {
        const existing = db.notes[existingIdx];
        db.notes[existingIdx] = {
          ...existing,
          subject_id: p.subject_id !== undefined ? p.subject_id : existing.subject_id,
          chapter_id: p.chapter_id !== undefined ? p.chapter_id : existing.chapter_id,
          lecture_id: p.lecture_id !== undefined ? p.lecture_id : existing.lecture_id,
          title: p.title.trim(),
          content: p.content ?? existing.content,
          tags: p.tags ?? existing.tags,
          is_pinned: p.is_pinned ?? existing.is_pinned,
          note_date: p.note_date ?? existing.note_date,
          updated_at: now,
        };
      } else {
        const created: StudyNote = {
          id: p.id || makeId('note'),
          subject_id: p.subject_id ?? null,
          chapter_id: p.chapter_id ?? null,
          lecture_id: p.lecture_id ?? null,
          title: p.title.trim(),
          content: p.content ?? '',
          tags: p.tags ?? [],
          is_pinned: p.is_pinned ?? false,
          note_date: p.note_date && isValidISODate(p.note_date) ? p.note_date : todayISO,
          created_at: now,
          updated_at: now,
        };
        db.notes.push(created);
      }
      return db;
    }

    case 'delete_note': {
      db.notes = db.notes.filter((n) => n.id !== action.id);
      return db;
    }

    case 'upsert_doubt': {
      const p = action.payload;
      if (!p.title || !p.title.trim()) {
        throw new ValidationError('Doubt question/title is required.');
      }
      const existingIdx = p.id ? db.doubts.findIndex((d) => d.id === p.id) : -1;
      if (existingIdx >= 0) {
        const existing = db.doubts[existingIdx];
        const nextStatus = p.status ?? existing.status;
        db.doubts[existingIdx] = {
          ...existing,
          subject_id: p.subject_id !== undefined ? p.subject_id : existing.subject_id,
          chapter_id: p.chapter_id !== undefined ? p.chapter_id : existing.chapter_id,
          lecture_id: p.lecture_id !== undefined ? p.lecture_id : existing.lecture_id,
          title: p.title.trim(),
          description: p.description ?? existing.description,
          topic: p.topic ?? existing.topic,
          priority: p.priority ?? existing.priority,
          status: nextStatus,
          resolution: p.resolution ?? existing.resolution,
          raised_date: p.raised_date ?? existing.raised_date,
          resolved_date:
            nextStatus === 'resolved'
              ? p.resolved_date ?? existing.resolved_date ?? todayISO
              : null,
          updated_at: now,
        };
      } else {
        const status = p.status ?? 'open';
        const created: Doubt = {
          id: p.id || makeId('dbt'),
          subject_id: p.subject_id ?? null,
          chapter_id: p.chapter_id ?? null,
          lecture_id: p.lecture_id ?? null,
          title: p.title.trim(),
          description: p.description ?? '',
          topic: p.topic ?? '',
          priority: p.priority ?? 'medium',
          status,
          resolution: p.resolution ?? '',
          raised_date: p.raised_date && isValidISODate(p.raised_date) ? p.raised_date : todayISO,
          resolved_date: status === 'resolved' ? p.resolved_date ?? todayISO : null,
          created_at: now,
          updated_at: now,
        };
        db.doubts.push(created);
      }
      return db;
    }

    case 'set_doubt_status': {
      const idx = db.doubts.findIndex((d) => d.id === action.id);
      if (idx === -1) throw new ValidationError('Doubt not found.');
      const existing = db.doubts[idx];
      db.doubts[idx] = {
        ...existing,
        status: action.status,
        resolution: action.resolution !== undefined ? action.resolution : existing.resolution,
        resolved_date:
          action.status === 'resolved'
            ? action.resolved_date ?? existing.resolved_date ?? todayISO
            : null,
        updated_at: now,
      };
      return db;
    }

    case 'delete_doubt': {
      db.doubts = db.doubts.filter((d) => d.id !== action.id);
      return db;
    }

    case 'restore_backup': {
      const b = action.backup;
      if (!b || typeof b !== 'object') {
        throw new ValidationError('Invalid backup file.');
      }
      const base = action.mode === 'replace' ? createDefaultDatabase() : db;
      const mergeById = <T extends { id: string }>(existing: T[], incoming?: T[]): T[] => {
        if (!Array.isArray(incoming)) return existing;
        if (action.mode === 'replace') return incoming;
        const map = new Map(existing.map((item) => [item.id, item]));
        for (const item of incoming) {
          if (item && typeof item.id === 'string') {
            map.set(item.id, item);
          }
        }
        return Array.from(map.values());
      };

      return {
        settings: b.settings ? { ...base.settings, ...b.settings, updated_at: now } : base.settings,
        subjects:
          Array.isArray(b.subjects) && b.subjects.length > 0 ? b.subjects : base.subjects,
        chapters: mergeById(base.chapters, b.chapters),
        lectures: mergeById(base.lectures, b.lectures),
        weekly_tasks: mergeById(base.weekly_tasks, b.weekly_tasks),
        schedule_updates: mergeById(base.schedule_updates, b.schedule_updates),
        daily_logs: mergeById(base.daily_logs, b.daily_logs),
        notes: mergeById(base.notes, b.notes),
        doubts: mergeById(base.doubts, b.doubts),
      };
    }

    case 'reset_database': {
      return createDefaultDatabase();
    }

    default:
      return db;
  }
}
