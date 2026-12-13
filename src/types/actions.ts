import type {
  Chapter,
  DailyLog,
  Doubt,
  DoubtStatus,
  Lecture,
  LectureStatus,
  NotificationSettings,
  ScheduleUpdate,
  StudyNookDatabase,
  StudyNote,
  StudySettings,
  Subject,
  WeeklyTask,
} from './study-nook';

export type StudyAction =
  | {
      type: 'update_settings';
      payload: Partial<
        Pick<
          StudySettings,
          'student_name' | 'exam_name' | 'exam_date' | 'calendar_start_date' | 'daily_study_goal_hours'
        >
      > & {
        notifications?: Partial<NotificationSettings>;
      };
    }
  | {
      type: 'dismiss_notifications';
      keys: string[];
      clear_all?: boolean;
    }
  | {
      type: 'update_subject';
      id: string;
      payload: Partial<Pick<Subject, 'name' | 'short_name' | 'schedule_start_date' | 'faculty' | 'notes'>>;
    }
  | {
      type: 'upsert_chapter';
      payload: Partial<Chapter> & { subject_id: string; name: string };
    }
  | { type: 'delete_chapter'; id: string }
  | {
      type: 'upsert_lecture';
      payload: Partial<Lecture> & { subject_id: string };
    }
  | {
      type: 'bulk_import_lectures';
      payload: {
        subject_id: string;
        auto_schedule: boolean;
        start_from_day?: number;
        rows: Array<{
          chapter_name?: string;
          lecture_number?: string;
          part?: string;
          title?: string;
          topic?: string;
          duration_minutes?: number | null;
          duration_label?: string;
          scheduled_date?: string | null;
          lecture_schedule_day?: number | null;
          notes?: string;
        }>;
      };
    }
  | {
      type: 'set_lecture_status';
      id: string;
      status: LectureStatus;
      completed_date?: string | null;
    }
  | {
      type: 'auto_schedule_subject';
      subject_id: string;
      only_unscheduled: boolean;
    }
  | { type: 'delete_lecture'; id: string }
  | {
      type: 'upsert_weekly_task';
      payload: Partial<WeeklyTask> & { week_start_date: string; title: string };
    }
  | {
      type: 'toggle_weekly_task';
      id: string;
      is_completed: boolean;
      completed_date?: string | null;
    }
  | {
      type: 'carry_forward_weekly_tasks';
      from_week_start: string;
      to_week_start: string;
    }
  | { type: 'delete_weekly_task'; id: string }
  | {
      type: 'upsert_schedule_update';
      payload: Partial<ScheduleUpdate> & { title: string; event_date: string };
    }
  | { type: 'delete_schedule_update'; id: string }
  | {
      type: 'upsert_daily_log';
      payload: Partial<DailyLog> & { log_date: string };
    }
  | {
      type: 'upsert_note';
      payload: Partial<StudyNote> & { title: string };
    }
  | { type: 'delete_note'; id: string }
  | {
      type: 'upsert_doubt';
      payload: Partial<Doubt> & { title: string };
    }
  | {
      type: 'set_doubt_status';
      id: string;
      status: DoubtStatus;
      resolution?: string;
      resolved_date?: string | null;
    }
  | { type: 'delete_doubt'; id: string }
  | {
      type: 'restore_backup';
      mode: 'replace' | 'merge';
      backup: Partial<StudyNookDatabase>;
    }
  | { type: 'reset_database' };
