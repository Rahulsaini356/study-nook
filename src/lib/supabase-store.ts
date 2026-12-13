import type { SupabaseClient } from '@supabase/supabase-js';
import type { StudyAction } from '@/types/actions';
import type {
  Chapter,
  DailyLog,
  Doubt,
  Lecture,
  ScheduleUpdate,
  StudyNookDatabase,
  StudyNote,
  StudySettings,
  Subject,
  WeeklyTask,
} from '@/types/study-nook';
import {
  computeGroupedSubjectSchedule,
  hasSplitMultiPartLectures,
} from './date-utils';
import {
  createDefaultDatabase,
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_SUBJECTS,
} from './default-data';
import { readExistingLocalDatabaseIfPresent } from './local-store';
import { applyStudyAction } from './mutations';
import {
  SOURCE_CHAPTERS,
  SOURCE_LECTURES,
  SOURCE_SCHEDULE_UPDATES,
} from './source-data';

function scopePrefix(userId: string): string {
  return userId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
}

export async function loadSupabaseDatabase(
  supabase: SupabaseClient,
  userId: string
): Promise<StudyNookDatabase> {
  const prefix = scopePrefix(userId);
  const defaults = createDefaultDatabase();

  const [
    settingsRes,
    subjectsRes,
    chaptersRes,
    lecturesRes,
    tasksRes,
    updatesRes,
    logsRes,
    notesRes,
    doubtsRes,
  ] = await Promise.all([
    supabase.from('study_settings').select('*').eq('user_id', userId).maybeSingle(),
    supabase
      .from('subjects')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true }),
    supabase
      .from('chapters')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true }),
    supabase
      .from('lectures')
      .select('*')
      .eq('user_id', userId)
      .order('sequence_order', { ascending: true }),
    supabase
      .from('weekly_tasks')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true }),
    supabase
      .from('schedule_updates')
      .select('*')
      .eq('user_id', userId)
      .order('event_date', { ascending: true }),
    supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', userId)
      .order('log_date', { ascending: false }),
    supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
    supabase
      .from('doubts')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
  ]);

  let settings = settingsRes.data as StudySettings | null;
  if (!settings) {
    const newSettings = {
      ...defaults.settings,
      id: `${prefix}-settings`,
      user_id: userId,
    };
    const { data, error } = await supabase
      .from('study_settings')
      .upsert(newSettings, { onConflict: 'user_id' })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    settings = data as StudySettings;
  } else {
    settings = {
      ...settings,
      notifications: {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        ...(settings.notifications ?? {}),
        dismissed_keys: settings.notifications?.dismissed_keys ?? [],
      },
    };
  }

  let subjects = (subjectsRes.data ?? []) as Subject[];
  let chapters = (chaptersRes.data ?? []) as Chapter[];
  let lectures = (lecturesRes.data ?? []) as Lecture[];
  let weeklyTasks = (tasksRes.data ?? []) as WeeklyTask[];
  let scheduleUpdates = (updatesRes.data ?? []) as ScheduleUpdate[];
  let dailyLogs = (logsRes.data ?? []) as DailyLog[];
  let notes = (notesRes.data ?? []) as StudyNote[];
  let doubts = (doubtsRes.data ?? []) as Doubt[];

  if (subjects.length === 0) {
    // Preserve all existing local workspace records (lectures, chapters, tests, notes, doubts, etc.)
    const existingLocal = await readExistingLocalDatabaseIfPresent();
    const sourceDb = existingLocal ?? createDefaultDatabase();

    if (existingLocal) {
      const migratedSettings = {
        ...sourceDb.settings,
        id: `${prefix}-settings`,
        user_id: userId,
      };
      const { data: setData, error: setErr } = await supabase
        .from('study_settings')
        .upsert(migratedSettings, { onConflict: 'user_id' })
        .select('*')
        .single();
      if (setErr) throw new Error(setErr.message);
      settings = setData as StudySettings;
    }

    const scopeId = (id: string) => `${prefix}-${id}`;
    const seedSubjects = (sourceDb.subjects.length > 0 ? sourceDb.subjects : DEFAULT_SUBJECTS).map(
      (s) => ({
        ...s,
        id: scopeId(s.id),
        user_id: userId,
      })
    );
    const { data, error } = await supabase
      .from('subjects')
      .insert(seedSubjects)
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) throw new Error(error.message);
    subjects = (data ?? []) as Subject[];

    const seedChapters = (existingLocal ? sourceDb.chapters : SOURCE_CHAPTERS).map((c) => ({
      ...c,
      id: scopeId(c.id),
      subject_id: scopeId(c.subject_id),
      user_id: userId,
    }));
    if (seedChapters.length > 0) {
      const { error: chErr } = await supabase.from('chapters').insert(seedChapters);
      if (chErr) throw new Error(chErr.message);
      chapters = seedChapters;
    }

    const seedLectures = (existingLocal ? sourceDb.lectures : SOURCE_LECTURES).map((l) => ({
      ...l,
      id: scopeId(l.id),
      subject_id: scopeId(l.subject_id),
      chapter_id: l.chapter_id ? scopeId(l.chapter_id) : null,
      user_id: userId,
    }));
    if (seedLectures.length > 0) {
      const { error: lecErr } = await supabase.from('lectures').insert(seedLectures);
      if (lecErr) throw new Error(lecErr.message);
      lectures = seedLectures;
    }

    const seedUpdates = (existingLocal ? sourceDb.schedule_updates : SOURCE_SCHEDULE_UPDATES).map(
      (u) => ({
        ...u,
        id: scopeId(u.id),
        subject_id: u.subject_id ? scopeId(u.subject_id) : null,
        user_id: userId,
      })
    );
    if (seedUpdates.length > 0) {
      const { error: updErr } = await supabase.from('schedule_updates').insert(seedUpdates);
      if (updErr) throw new Error(updErr.message);
      scheduleUpdates = seedUpdates;
    }

    if (existingLocal && sourceDb.weekly_tasks.length > 0) {
      const seedTasks = sourceDb.weekly_tasks.map((t) => ({
        ...t,
        id: scopeId(t.id),
        subject_id: t.subject_id ? scopeId(t.subject_id) : null,
        user_id: userId,
      }));
      const { error: tErr } = await supabase.from('weekly_tasks').insert(seedTasks);
      if (tErr) throw new Error(tErr.message);
      weeklyTasks = seedTasks;
    }

    if (existingLocal && sourceDb.daily_logs.length > 0) {
      const seedLogs = sourceDb.daily_logs.map((d) => ({
        ...d,
        id: scopeId(d.id),
        user_id: userId,
      }));
      const { error: lErr } = await supabase.from('daily_logs').insert(seedLogs);
      if (lErr) throw new Error(lErr.message);
      dailyLogs = seedLogs;
    }

    if (existingLocal && sourceDb.notes.length > 0) {
      const seedNotes = sourceDb.notes.map((n) => ({
        ...n,
        id: scopeId(n.id),
        subject_id: n.subject_id ? scopeId(n.subject_id) : null,
        chapter_id: n.chapter_id ? scopeId(n.chapter_id) : null,
        lecture_id: n.lecture_id ? scopeId(n.lecture_id) : null,
        user_id: userId,
      }));
      const { error: nErr } = await supabase.from('notes').insert(seedNotes);
      if (nErr) throw new Error(nErr.message);
      notes = seedNotes;
    }

    if (existingLocal && sourceDb.doubts.length > 0) {
      const seedDoubts = sourceDb.doubts.map((d) => ({
        ...d,
        id: scopeId(d.id),
        subject_id: d.subject_id ? scopeId(d.subject_id) : null,
        chapter_id: d.chapter_id ? scopeId(d.chapter_id) : null,
        lecture_id: d.lecture_id ? scopeId(d.lecture_id) : null,
        user_id: userId,
      }));
      const { error: dErr } = await supabase.from('doubts').insert(seedDoubts);
      if (dErr) throw new Error(dErr.message);
      doubts = seedDoubts;
    }
  }

  const advAccSubject = subjects.find(
    (s) => s.slug === 'advanced-accounting' || s.id.endsWith('subj-adv-acc')
  );
  if (advAccSubject) {
    const accLectures = lectures
      .filter((l) => l.subject_id === advAccSubject.id)
      .sort((a, b) => a.sequence_order - b.sequence_order);
    const firstPart1 = accLectures[0];
    const firstPart2 = accLectures[1];
    if (
      firstPart1 &&
      firstPart2 &&
      firstPart1.lecture_number === '01' &&
      firstPart2.lecture_number === '01' &&
      firstPart1.lecture_schedule_day === 1 &&
      firstPart2.lecture_schedule_day === 2 &&
      hasSplitMultiPartLectures(accLectures)
    ) {
      const grouped = computeGroupedSubjectSchedule(
        accLectures,
        advAccSubject.schedule_start_date,
        false
      );
      const nowIso = new Date().toISOString();
      const updatedAccRows: Lecture[] = [];
      lectures = lectures.map((lec) => {
        const assigned = grouped.get(lec.id);
        if (!assigned) return lec;
        const nextLec: Lecture = {
          ...lec,
          lecture_schedule_day: assigned.lecture_schedule_day,
          scheduled_date: assigned.scheduled_date,
          original_scheduled_date: assigned.original_scheduled_date,
          updated_at: nowIso,
        };
        updatedAccRows.push(nextLec);
        return nextLec;
      });
      if (updatedAccRows.length > 0) {
        const rows = updatedAccRows.map((item) => ({ ...item, user_id: userId }));
        const { error: repairErr } = await supabase
          .from('lectures')
          .upsert(rows, { onConflict: 'id' });
        if (repairErr) {
          throw new Error(`lectures auto-group repair failed: ${repairErr.message}`);
        }
      }
    }
  }

  return {
    settings,
    subjects,
    chapters,
    lectures,
    weekly_tasks: weeklyTasks,
    schedule_updates: scheduleUpdates,
    daily_logs: dailyLogs,
    notes,
    doubts,
  };
}

async function syncCollectionDiff<T extends { id: string }>(
  supabase: SupabaseClient,
  table: string,
  userId: string,
  prev: T[],
  next: T[]
) {
  const prevMap = new Map(prev.map((item) => [item.id, item]));
  const nextMap = new Map(next.map((item) => [item.id, item]));

  const deletedIds = prev.filter((item) => !nextMap.has(item.id)).map((item) => item.id);
  if (deletedIds.length > 0) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('user_id', userId)
      .in('id', deletedIds);
    if (error) throw new Error(`${table} delete failed: ${error.message}`);
  }

  const changed = next.filter((item) => {
    const old = prevMap.get(item.id);
    if (!old) return true;
    return JSON.stringify(old) !== JSON.stringify(item);
  });

  if (changed.length > 0) {
    const rows = changed.map((item) => ({ ...item, user_id: userId }));
    const { error } = await supabase.from(table).upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(`${table} upsert failed: ${error.message}`);
  }
}

export async function mutateSupabaseDatabase(
  supabase: SupabaseClient,
  userId: string,
  action: StudyAction
): Promise<StudyNookDatabase> {
  const current = await loadSupabaseDatabase(supabase, userId);

  // If resetting or restoring backup, keep user's scoped subject/settings IDs consistent
  let next = applyStudyAction(current, action);
  if (action.type === 'reset_database') {
    const prefix = scopePrefix(userId);
    next = {
      ...next,
      settings: { ...next.settings, id: `${prefix}-settings` },
      subjects: next.subjects.map((s) => ({ ...s, id: `${prefix}-${s.id}` })),
      chapters: next.chapters.map((c) => ({
        ...c,
        id: `${prefix}-${c.id}`,
        subject_id: `${prefix}-${c.subject_id}`,
      })),
      lectures: next.lectures.map((l) => ({
        ...l,
        id: `${prefix}-${l.id}`,
        subject_id: `${prefix}-${l.subject_id}`,
        chapter_id: l.chapter_id ? `${prefix}-${l.chapter_id}` : null,
      })),
      schedule_updates: next.schedule_updates.map((u) => ({
        ...u,
        id: `${prefix}-${u.id}`,
        subject_id: u.subject_id ? `${prefix}-${u.subject_id}` : null,
      })),
    };
  }

  if (JSON.stringify(current.settings) !== JSON.stringify(next.settings)) {
    const { error } = await supabase
      .from('study_settings')
      .upsert({ ...next.settings, user_id: userId }, { onConflict: 'id' });
    if (error) throw new Error(`study_settings update failed: ${error.message}`);
  }

  await syncCollectionDiff(supabase, 'subjects', userId, current.subjects, next.subjects);
  await syncCollectionDiff(supabase, 'chapters', userId, current.chapters, next.chapters);
  await syncCollectionDiff(supabase, 'lectures', userId, current.lectures, next.lectures);
  await syncCollectionDiff(supabase, 'weekly_tasks', userId, current.weekly_tasks, next.weekly_tasks);
  await syncCollectionDiff(
    supabase,
    'schedule_updates',
    userId,
    current.schedule_updates,
    next.schedule_updates
  );
  await syncCollectionDiff(supabase, 'daily_logs', userId, current.daily_logs, next.daily_logs);
  await syncCollectionDiff(supabase, 'notes', userId, current.notes, next.notes);
  await syncCollectionDiff(supabase, 'doubts', userId, current.doubts, next.doubts);

  return next;
}
