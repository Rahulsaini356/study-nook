import type {
  NotificationSettings,
  StudyNookDatabase,
  Subject,
} from '@/types/study-nook';
import { DEFAULT_CALENDAR_START_DATE, DEFAULT_EXAM_DATE } from './date-utils';
import {
  SOURCE_CHAPTERS,
  SOURCE_LECTURES,
  SOURCE_SCHEDULE_UPDATES,
} from './source-data';

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  browser_enabled: true,
  sound_enabled: true,
  winter_snow_enabled: true,
  morning_digest_time: '07:30',
  evening_nudge_time: '21:00',
  class_lead_minutes: 15,
  notify_classes: true,
  notify_updates: true,
  notify_backlogs: true,
  notify_tasks_doubts: true,
  dismissed_keys: [],
};

export const DEFAULT_SUBJECTS: Subject[] = [
  {
    id: 'subj-adv-acc',
    slug: 'advanced-accounting',
    name: 'Advanced Accounting',
    short_name: 'Accounts',
    color_key: 'lavender',
    schedule_start_date: DEFAULT_CALENDAR_START_DATE,
    faculty: 'BB Virtuals',
    notes: '',
    sort_order: 1,
  },
  {
    id: 'subj-law',
    slug: 'law',
    name: 'Law',
    short_name: 'Law',
    color_key: 'blush',
    schedule_start_date: DEFAULT_CALENDAR_START_DATE,
    faculty: 'CA Shubham Singhal (AIR 4)',
    notes: '',
    sort_order: 2,
  },
  {
    id: 'subj-direct-tax',
    slug: 'direct-tax',
    name: 'Direct Tax',
    short_name: 'Direct Tax',
    color_key: 'sage',
    schedule_start_date: DEFAULT_CALENDAR_START_DATE,
    faculty: '',
    notes: '',
    sort_order: 3,
  },
];

export function createEmptyShellDatabase(
  updatedAt = '2026-11-16T00:00:00.000Z'
): StudyNookDatabase {
  return {
    settings: {
      id: 'settings-default',
      student_name: 'CA Intermediate Aspirant',
      exam_name: 'CA Intermediate — September 2027',
      exam_date: DEFAULT_EXAM_DATE,
      calendar_start_date: DEFAULT_CALENDAR_START_DATE,
      daily_study_goal_hours: 8,
      notifications: { ...DEFAULT_NOTIFICATION_SETTINGS, dismissed_keys: [] },
      updated_at: updatedAt,
    },
    subjects: [],
    chapters: [],
    lectures: [],
    weekly_tasks: [],
    schedule_updates: [],
    daily_logs: [],
    notes: [],
    doubts: [],
  };
}

export function createDefaultDatabase(
  updatedAt = '2026-11-16T00:00:00.000Z'
): StudyNookDatabase {
  return {
    settings: {
      id: 'settings-default',
      student_name: 'CA Intermediate Aspirant',
      exam_name: 'CA Intermediate — September 2027',
      exam_date: DEFAULT_EXAM_DATE,
      calendar_start_date: DEFAULT_CALENDAR_START_DATE,
      daily_study_goal_hours: 8,
      notifications: { ...DEFAULT_NOTIFICATION_SETTINGS, dismissed_keys: [] },
      updated_at: updatedAt,
    },
    subjects: DEFAULT_SUBJECTS.map((s) => ({ ...s })),
    chapters: SOURCE_CHAPTERS.map((c) => ({ ...c })),
    lectures: SOURCE_LECTURES.map((l) => ({ ...l })),
    weekly_tasks: [],
    schedule_updates: SOURCE_SCHEDULE_UPDATES.map((u) => ({ ...u })),
    daily_logs: [],
    notes: [],
    doubts: [],
  };
}
