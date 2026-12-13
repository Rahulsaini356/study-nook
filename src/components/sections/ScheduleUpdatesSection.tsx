'use client';

import React, { useMemo, useState } from 'react';
import { CalendarCheck, Edit3, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { formatReadableDate, getCalendarDayNumber } from '@/lib/date-utils';
import type {
  ScheduleUpdate,
  ScheduleUpdateStatus,
  ScheduleUpdateType,
} from '@/types/study-nook';
import { useStudyNook } from '../StudyNookProvider';
import {
  DiaryCard,
  EmptyState,
  Modal,
  PrimaryButton,
  SectionHeader,
  SoftButton,
  SubjectBadge,
} from '../ui';

const TYPE_LABELS: Record<ScheduleUpdateType, string> = {
  sunday_test: 'Sunday Test',
  extra_class: 'Extra Class',
  mock_exam: 'Mock Exam',
  revision_session: 'Revision Session',
  announcement: 'Schedule Notice',
};

const STATUS_STYLE: Record<ScheduleUpdateStatus, string> = {
  upcoming: 'bg-[#EFE8FA] text-[#3B2366]',
  completed: 'bg-[#CCE3CA] text-[#17361D]',
  missed: 'bg-[#F7CEDB] text-[#6E1F39]',
  cancelled: 'bg-[#F2ECE6] text-[#5A4D48]',
};

export function ScheduleUpdatesSection() {
  const { db, todayISO, subjectsById, dispatch, saving } = useStudyNook();

  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [updateType, setUpdateType] = useState<ScheduleUpdateType>('sunday_test');
  const [subjectId, setSubjectId] = useState('');
  const [eventDate, setEventDate] = useState(todayISO);
  const [startTime, setStartTime] = useState('');
  const [durationLabel, setDurationLabel] = useState('');
  const [syllabus, setSyllabus] = useState('');
  const [status, setStatus] = useState<ScheduleUpdateStatus>('upcoming');
  const [score, setScore] = useState('');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.schedule_updates
      .filter((u) => {
        if (typeFilter !== 'all' && u.update_type !== typeFilter) return false;
        if (statusFilter !== 'all' && u.status !== statusFilter) return false;
        if (q) {
          const hay = [u.title, u.syllabus, u.notes, u.score].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.event_date.localeCompare(b.event_date));
  }, [db.schedule_updates, typeFilter, statusFilter, search]);

  function openNew() {
    setEditingId(null);
    setTitle('');
    setUpdateType('sunday_test');
    setSubjectId('');
    setEventDate(todayISO);
    setStartTime('');
    setDurationLabel('');
    setSyllabus('');
    setStatus('upcoming');
    setScore('');
    setNotes('');
    setModalOpen(true);
  }

  function openEdit(u: ScheduleUpdate) {
    setEditingId(u.id);
    setTitle(u.title);
    setUpdateType(u.update_type);
    setSubjectId(u.subject_id ?? '');
    setEventDate(u.event_date);
    setStartTime(u.start_time);
    setDurationLabel(u.duration_label);
    setSyllabus(u.syllabus);
    setStatus(u.status);
    setScore(u.score);
    setNotes(u.notes);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const ok = await dispatch(
      {
        type: 'upsert_schedule_update',
        payload: {
          id: editingId ?? undefined,
          subject_id: subjectId || null,
          title,
          update_type: updateType,
          event_date: eventDate,
          start_time: startTime,
          duration_label: durationLabel,
          syllabus,
          status,
          score,
          notes,
        },
      },
      editingId ? 'Schedule update saved ♡' : 'Schedule update added ♡'
    );
    if (ok) setModalOpen(false);
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Schedule Updates"
        subtitle="Track Sunday tests, mock exams, extra classes & revision marathons without affecting Calendar Day or Mon–Sat Lecture Day numbers."
        action={
          <PrimaryButton type="button" onClick={openNew}>
            <Plus className="h-4 w-4" /> Add Test / Update
          </PrimaryButton>
        }
      />

      <DiaryCard className="p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors ${
              typeFilter === 'all'
                ? 'bg-[#1F1917] text-white border-[#1F1917]'
                : 'bg-[#F5EDE4] text-[#423834] border-[#D8C7B9] hover:bg-[#EFE3D7]'
            }`}
          >
            All ({db.schedule_updates.length})
          </button>
          {Object.entries(TYPE_LABELS).map(([k, label]) => {
            const cnt = db.schedule_updates.filter((u) => u.update_type === k).length;
            const active = typeFilter === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setTypeFilter(k)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#FCE8EE] text-[#6E1F39] border-[#E3A8BB]'
                    : 'bg-[#FFFFFF] text-[#423834] border-[#D8C7B9] hover:bg-[#F5EDE4]'
                }`}
              >
                {label} ({cnt})
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2 relative">
            <Search className="h-4 w-4 text-[#685A54] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search test title, syllabus, score..."
              className="diary-input w-full pl-9 pr-3 py-2"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="diary-input px-3 py-2"
          >
            <option value="all">All Statuses</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="missed">Missed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </DiaryCard>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="No schedule updates yet"
          description="Add Sunday chapter tests, extra coaching sessions, or mock papers here. Both numbering systems remain completely unaffected."
          action={
            <PrimaryButton type="button" onClick={openNew}>
              <Plus className="h-4 w-4" /> Add Test / Update
            </PrimaryButton>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((upd) => {
            const subj = upd.subject_id ? subjectsById.get(upd.subject_id) : null;
            const calDay = getCalendarDayNumber(
              upd.event_date,
              db.settings.calendar_start_date
            );
            return (
              <div
                key={upd.id}
                className="diary-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <SubjectBadge subject={subj} size="xs" />
                    <span className="rounded-full bg-[#FCE8EE] text-[#6E1F39] px-2.5 py-0.5 text-[11px] font-semibold">
                      {TYPE_LABELS[upd.update_type]}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        STATUS_STYLE[upd.status]
                      }`}
                    >
                      {upd.status}
                    </span>
                    {upd.score ? (
                      <span className="rounded-full bg-[#EFF5EF] border border-[#CFE0CC] text-[#17361D] px-2.5 py-0.5 text-[11px] font-semibold">
                        Score: {upd.score}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm sm:text-base font-medium text-[#1F1917]">{upd.title}</p>
                  <p className="text-xs text-[#524642] mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <CalendarCheck className="h-3.5 w-3.5" />
                      {formatReadableDate(upd.event_date, {
                        includeWeekday: true,
                        shortMonth: true,
                      })}
                      {calDay ? ` (Cal Day ${calDay})` : ''}
                    </span>
                    {upd.start_time ? <span>• {upd.start_time}</span> : null}
                    {upd.duration_label ? <span>• {upd.duration_label}</span> : null}
                  </p>
                  {upd.syllabus ? (
                    <p className="text-xs text-[#362E2B] mt-1">Syllabus: {upd.syllabus}</p>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(upd)}
                    aria-label="Edit schedule update"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[#F2E7DC] hover:bg-[#EFE4DA] border border-[#CDB9A8] flex items-center justify-center text-[#362E2B]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Delete this schedule update?')) {
                        void dispatch(
                          { type: 'delete_schedule_update', id: upd.id },
                          'Schedule update deleted.'
                        );
                      }
                    }}
                    aria-label="Delete schedule update"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[#FCE8EE] hover:bg-[#F7CEDB] border border-[#E3A8BB] flex items-center justify-center text-[#6E1F39]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Schedule Update' : 'Add Test / Schedule Update'}
        subtitle="Additional Sunday tests & classes never alter Calendar Day or Lecture Schedule Day counts."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sunday Test #1 — Accounting Standards"
              className="diary-input w-full px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Type</label>
              <select
                value={updateType}
                onChange={(e) => setUpdateType(e.target.value as ScheduleUpdateType)}
                className="diary-input w-full px-3 py-2"
              >
                {Object.entries(TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="diary-input w-full px-3 py-2"
              >
                <option value="">Combined / All Subjects</option>
                {db.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Date</label>
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Start Time</label>
              <input
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="e.g. 10:00 AM"
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Duration</label>
              <input
                type="text"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                placeholder="e.g. 1h 30m"
                className="diary-input w-full px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ScheduleUpdateStatus)}
                className="diary-input w-full px-3 py-2"
              >
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
                <option value="missed">Missed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Score / Marks (optional)
              </label>
              <input
                type="text"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                placeholder="e.g. 44/50"
                className="diary-input w-full px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">Syllabus</label>
            <input
              type="text"
              value={syllabus}
              onChange={(e) => setSyllabus(e.target.value)}
              placeholder="Chapters or sections included..."
              className="diary-input w-full px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="diary-input w-full px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SoftButton type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </SoftButton>
            <PrimaryButton type="submit" disabled={saving}>
              {editingId ? 'Save Changes' : 'Add Update'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
