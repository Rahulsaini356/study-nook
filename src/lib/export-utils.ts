import type { StudyNookDatabase } from '@/types/study-nook';

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = Array.isArray(value) ? value.join('; ') : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function arrayToCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: Array<{ key: keyof T; header: string }>
): string {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(row[c.key])).join(',')
  );
  return [headerLine, ...dataLines].join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFullJsonBackup(db: StudyNookDatabase, dateStamp: string) {
  const json = JSON.stringify(db, null, 2);
  downloadTextFile(
    `study-nook-backup-${dateStamp}.json`,
    json,
    'application/json;charset=utf-8'
  );
}

export function exportLecturesCsv(db: StudyNookDatabase, dateStamp: string) {
  const subjMap = new Map(db.subjects.map((s) => [s.id, s.name]));
  const rows = db.lectures.map((l) => ({
    subject: subjMap.get(l.subject_id) ?? l.subject_id,
    sequence_order: l.sequence_order,
    lecture_number: l.lecture_number,
    part: l.part,
    title: l.title,
    chapter_name: l.chapter_name,
    topic: l.topic,
    duration_label: l.duration_label,
    duration_minutes: l.duration_minutes ?? '',
    lecture_schedule_day: l.lecture_schedule_day ?? '',
    scheduled_date: l.scheduled_date ?? '',
    original_scheduled_date: l.original_scheduled_date ?? '',
    status: l.status,
    completed_date: l.completed_date ?? '',
    revision_count: l.revision_count,
    notes: l.notes,
  }));

  const csv = arrayToCsv(rows, [
    { key: 'subject', header: 'Subject' },
    { key: 'sequence_order', header: 'Sequence' },
    { key: 'lecture_number', header: 'Lecture No' },
    { key: 'part', header: 'Part' },
    { key: 'title', header: 'Title' },
    { key: 'chapter_name', header: 'Chapter' },
    { key: 'topic', header: 'Topic' },
    { key: 'duration_label', header: 'Duration' },
    { key: 'duration_minutes', header: 'Duration Minutes' },
    { key: 'lecture_schedule_day', header: 'Lecture Schedule Day' },
    { key: 'scheduled_date', header: 'Scheduled Date' },
    { key: 'original_scheduled_date', header: 'Original Scheduled Date' },
    { key: 'status', header: 'Status' },
    { key: 'completed_date', header: 'Completed Date' },
    { key: 'revision_count', header: 'Revisions' },
    { key: 'notes', header: 'Notes' },
  ]);

  downloadTextFile(`study-nook-lectures-${dateStamp}.csv`, csv, 'text/csv;charset=utf-8');
}

export function exportEntityCsv(
  entity: 'doubts' | 'weekly_tasks' | 'schedule_updates' | 'notes',
  db: StudyNookDatabase,
  dateStamp: string
) {
  const subjMap = new Map(db.subjects.map((s) => [s.id, s.name]));

  if (entity === 'doubts') {
    const rows = db.doubts.map((d) => ({
      subject: d.subject_id ? (subjMap.get(d.subject_id) ?? '') : 'General',
      title: d.title,
      topic: d.topic,
      priority: d.priority,
      status: d.status,
      raised_date: d.raised_date,
      resolved_date: d.resolved_date ?? '',
      description: d.description,
      resolution: d.resolution,
    }));
    const csv = arrayToCsv(rows, [
      { key: 'subject', header: 'Subject' },
      { key: 'title', header: 'Question / Title' },
      { key: 'topic', header: 'Topic' },
      { key: 'priority', header: 'Priority' },
      { key: 'status', header: 'Status' },
      { key: 'raised_date', header: 'Raised Date' },
      { key: 'resolved_date', header: 'Resolved Date' },
      { key: 'description', header: 'Details' },
      { key: 'resolution', header: 'Resolution' },
    ]);
    downloadTextFile(`study-nook-doubts-${dateStamp}.csv`, csv, 'text/csv;charset=utf-8');
    return;
  }

  if (entity === 'weekly_tasks') {
    const rows = db.weekly_tasks.map((t) => ({
      week_start_date: t.week_start_date,
      subject: t.subject_id ? (subjMap.get(t.subject_id) ?? '') : 'All',
      title: t.title,
      priority: t.priority,
      is_completed: t.is_completed ? 'Yes' : 'No',
      completed_date: t.completed_date ?? '',
      carried_from_week: t.carried_from_week ?? '',
      description: t.description,
    }));
    const csv = arrayToCsv(rows, [
      { key: 'week_start_date', header: 'Week Start' },
      { key: 'subject', header: 'Subject' },
      { key: 'title', header: 'Task' },
      { key: 'priority', header: 'Priority' },
      { key: 'is_completed', header: 'Completed' },
      { key: 'completed_date', header: 'Completed Date' },
      { key: 'carried_from_week', header: 'Carried From' },
      { key: 'description', header: 'Description' },
    ]);
    downloadTextFile(`study-nook-weekly-tasks-${dateStamp}.csv`, csv, 'text/csv;charset=utf-8');
    return;
  }

  if (entity === 'schedule_updates') {
    const rows = db.schedule_updates.map((u) => ({
      event_date: u.event_date,
      subject: u.subject_id ? (subjMap.get(u.subject_id) ?? '') : 'Combined / All',
      update_type: u.update_type,
      title: u.title,
      start_time: u.start_time,
      duration_label: u.duration_label,
      status: u.status,
      score: u.score,
      syllabus: u.syllabus,
      notes: u.notes,
    }));
    const csv = arrayToCsv(rows, [
      { key: 'event_date', header: 'Date' },
      { key: 'subject', header: 'Subject' },
      { key: 'update_type', header: 'Type' },
      { key: 'title', header: 'Title' },
      { key: 'start_time', header: 'Time' },
      { key: 'duration_label', header: 'Duration' },
      { key: 'status', header: 'Status' },
      { key: 'score', header: 'Score' },
      { key: 'syllabus', header: 'Syllabus' },
      { key: 'notes', header: 'Notes' },
    ]);
    downloadTextFile(`study-nook-schedule-updates-${dateStamp}.csv`, csv, 'text/csv;charset=utf-8');
    return;
  }

  const rows = db.notes.map((n) => ({
    note_date: n.note_date,
    subject: n.subject_id ? (subjMap.get(n.subject_id) ?? '') : 'General',
    title: n.title,
    tags: n.tags.join(', '),
    is_pinned: n.is_pinned ? 'Yes' : 'No',
    content: n.content,
  }));
  const csv = arrayToCsv(rows, [
    { key: 'note_date', header: 'Date' },
    { key: 'subject', header: 'Subject' },
    { key: 'title', header: 'Title' },
    { key: 'tags', header: 'Tags' },
    { key: 'is_pinned', header: 'Pinned' },
    { key: 'content', header: 'Content' },
  ]);
  downloadTextFile(`study-nook-notes-${dateStamp}.csv`, csv, 'text/csv;charset=utf-8');
}
