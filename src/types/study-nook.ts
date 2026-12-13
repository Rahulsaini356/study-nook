export type SubjectSlug = 'advanced-accounting' | 'law' | 'direct-tax';
export type SubjectColorKey = 'lavender' | 'blush' | 'sage';

export type LectureStatus = 'pending' | 'in_progress' | 'completed' | 'skipped';
export type ChapterStatus = 'not_started' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';
export type ScheduleUpdateType =
  | 'sunday_test'
  | 'extra_class'
  | 'mock_exam'
  | 'revision_session'
  | 'announcement';
export type ScheduleUpdateStatus = 'upcoming' | 'completed' | 'missed' | 'cancelled';
export type DoubtStatus = 'open' | 'in_review' | 'clarified' | 'resolved';

export type NavSectionId =
  | 'dashboard'
  | 'day-planner'
  | 'lecture-tracker'
  | 'backlogs'
  | 'weekly-tasks'
  | 'schedule-updates'
  | 'calendar'
  | 'subjects'
  | 'notes'
  | 'doubts'
  | 'progress'
  | 'settings';

export interface NotificationSettings {
  browser_enabled: boolean;
  sound_enabled: boolean;
  winter_snow_enabled: boolean;
  morning_digest_time: string; // HH:MM (24h)
  evening_nudge_time: string; // HH:MM (24h)
  class_lead_minutes: number;
  notify_classes: boolean;
  notify_updates: boolean;
  notify_backlogs: boolean;
  notify_tasks_doubts: boolean;
  dismissed_keys: string[];
}

export interface StudySettings {
  id: string;
  student_name: string;
  exam_name: string;
  exam_date: string; // YYYY-MM-DD
  calendar_start_date: string; // Default 2026-11-16
  daily_study_goal_hours: number;
  notifications: NotificationSettings;
  updated_at: string;
}

export interface Subject {
  id: string;
  slug: SubjectSlug;
  name: string;
  short_name: string;
  color_key: SubjectColorKey;
  schedule_start_date: string; // Default 2026-11-16
  faculty: string;
  notes: string;
  sort_order: number;
}

export interface Chapter {
  id: string;
  subject_id: string;
  chapter_number: string;
  name: string;
  target_lectures: number | null;
  status: ChapterStatus;
  notes: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Lecture {
  id: string;
  subject_id: string;
  chapter_id: string | null;
  chapter_name: string;
  lecture_number: string;
  part: string;
  title: string;
  topic: string;
  duration_minutes: number | null;
  duration_label: string;
  sequence_order: number;
  lecture_schedule_day: number | null;
  scheduled_date: string | null; // YYYY-MM-DD
  original_scheduled_date: string | null; // Preserved original scheduled date
  status: LectureStatus;
  completed_date: string | null; // YYYY-MM-DD
  revision_count: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface WeeklyTask {
  id: string;
  subject_id: string | null;
  week_start_date: string; // Monday YYYY-MM-DD
  title: string;
  description: string;
  priority: TaskPriority;
  is_completed: boolean;
  completed_date: string | null;
  carried_from_week: string | null;
  carry_forward_count: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ScheduleUpdate {
  id: string;
  subject_id: string | null; // null = Combined / All Subjects
  title: string;
  update_type: ScheduleUpdateType;
  event_date: string; // YYYY-MM-DD
  start_time: string;
  duration_label: string;
  syllabus: string;
  status: ScheduleUpdateStatus;
  score: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface DailyLog {
  id: string;
  log_date: string; // YYYY-MM-DD
  mood: string;
  study_hours: number | null;
  plan_summary: string;
  reflection: string;
  created_at: string;
  updated_at: string;
}

export interface StudyNote {
  id: string;
  subject_id: string | null;
  chapter_id: string | null;
  lecture_id: string | null;
  title: string;
  content: string;
  tags: string[];
  is_pinned: boolean;
  note_date: string; // YYYY-MM-DD
  created_at: string;
  updated_at: string;
}

export interface Doubt {
  id: string;
  subject_id: string | null;
  chapter_id: string | null;
  lecture_id: string | null;
  title: string;
  description: string;
  topic: string;
  priority: TaskPriority;
  status: DoubtStatus;
  resolution: string;
  raised_date: string; // YYYY-MM-DD
  resolved_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudyNookDatabase {
  settings: StudySettings;
  subjects: Subject[];
  chapters: Chapter[];
  lectures: Lecture[];
  weekly_tasks: WeeklyTask[];
  schedule_updates: ScheduleUpdate[];
  daily_logs: DailyLog[];
  notes: StudyNote[];
  doubts: Doubt[];
}

export interface StorageMeta {
  mode: 'supabase' | 'local-trial';
  supabaseConfigured: boolean;
  localTrialConfigured: boolean;
  ownerConfigured: boolean;
  userEmail: string | null;
  userId: string | null;
  authError?: string | null;
}
