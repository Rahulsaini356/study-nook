'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarClock,
  Clock,
  Edit3,
  FileSpreadsheet,
  ListChecks,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  formatShortDate,
  getCalendarDayNumber,
  hasSplitMultiPartLectures,
  isLectureBacklog,
  isSunday,
} from '@/lib/date-utils';
import { parseBulkLectureLines } from '@/lib/import-parser';
import { getSubjectTheme } from '@/lib/subject-theme';
import type { Lecture, LectureStatus } from '@/types/study-nook';
import { AnimatedLectureCheckbox } from '../AnimatedLectureCheckbox';
import { SubjectIllustration } from '../DiaryMotifs';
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

const STATUS_LABELS: Record<LectureStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  skipped: 'Skipped',
};

const STATUS_BADGES: Record<LectureStatus, string> = {
  pending: 'bg-[#FAF2EB] text-[#7A6357] border-[#E8D8CA]',
  in_progress: 'bg-[#DFD0F8] text-[#3B2366] border-[#D5C3F0]',
  completed: 'bg-[#CCE3CA] text-[#17361D] border-[#BBD4B6]',
  skipped: 'bg-[#F2ECE6] text-[#5A4D48] border-[#E0D6CE]',
};

export function LectureTrackerSection() {
  const { db, todayISO, subjectsById, dispatch, saving } = useStudyNook();

  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'sequence' | 'date_asc' | 'date_desc' | 'status'>(
    'sequence'
  );
  const [visibleLimit, setVisibleLimit] = useState<number>(30);

  // Add/Edit Modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formSubjectId, setFormSubjectId] = useState<string>(db.subjects[0]?.id ?? '');
  const [formChapterId, setFormChapterId] = useState<string>('');
  const [formChapterName, setFormChapterName] = useState('');
  const [formLectureNo, setFormLectureNo] = useState('');
  const [formPart, setFormPart] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formTopic, setFormTopic] = useState('');
  const [formDurationLabel, setFormDurationLabel] = useState('');
  const [formDurationMins, setFormDurationMins] = useState('');
  const [formScheduledDate, setFormScheduledDate] = useState('');
  const [formScheduleDay, setFormScheduleDay] = useState('');
  const [formStatus, setFormStatus] = useState<LectureStatus>('pending');
  const [formCompletedDate, setFormCompletedDate] = useState('');
  const [formRevisionCount, setFormRevisionCount] = useState('0');
  const [formNotes, setFormNotes] = useState('');

  // Bulk Import Modal state
  const [importOpen, setImportOpen] = useState(false);
  const [importSubjectId, setImportSubjectId] = useState<string>(db.subjects[0]?.id ?? '');
  const [importRawText, setImportRawText] = useState('');
  const [importAutoSchedule, setImportAutoSchedule] = useState(true);
  const [importStartDay, setImportStartDay] = useState('');

  const parsedPreview = useMemo(() => parseBulkLectureLines(importRawText), [importRawText]);

  const subjectChapters = useMemo(
    () => db.chapters.filter((c) => c.subject_id === formSubjectId),
    [db.chapters, formSubjectId]
  );

  const availableChapterNames = useMemo(() => {
    const names = new Set<string>();
    for (const lec of db.lectures) {
      if (subjectFilter !== 'all' && lec.subject_id !== subjectFilter) continue;
      if (lec.chapter_name) names.add(lec.chapter_name);
    }
    return Array.from(names);
  }, [db.lectures, subjectFilter]);

  const filteredLectures = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = db.lectures.filter((lec) => {
      if (subjectFilter !== 'all' && lec.subject_id !== subjectFilter) return false;
      if (chapterFilter !== 'all' && lec.chapter_name !== chapterFilter) return false;
      if (statusFilter === 'backlog') {
        if (!isLectureBacklog(lec, todayISO)) return false;
      } else if (statusFilter !== 'all' && lec.status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = [
          lec.lecture_number,
          lec.part,
          lec.title,
          lec.chapter_name,
          lec.topic,
          lec.notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'date_asc') {
        return (a.scheduled_date ?? '9999-12-31').localeCompare(
          b.scheduled_date ?? '9999-12-31'
        );
      }
      if (sortBy === 'date_desc') {
        return (b.scheduled_date ?? '').localeCompare(a.scheduled_date ?? '');
      }
      if (sortBy === 'status') {
        return a.status.localeCompare(b.status) || a.sequence_order - b.sequence_order;
      }
      const subjA = subjectsById.get(a.subject_id)?.sort_order ?? 99;
      const subjB = subjectsById.get(b.subject_id)?.sort_order ?? 99;
      return subjA - subjB || a.sequence_order - b.sequence_order;
    });
  }, [db.lectures, subjectFilter, chapterFilter, statusFilter, search, sortBy, todayISO, subjectsById]);

  const visibleLectures = filteredLectures.slice(0, visibleLimit);

  const selectedSubjectLectures = useMemo(
    () =>
      subjectFilter === 'all'
        ? []
        : db.lectures.filter((l) => l.subject_id === subjectFilter),
    [db.lectures, subjectFilter]
  );

  const unscheduledInSubjectCount = useMemo(
    () => selectedSubjectLectures.filter((l) => !l.scheduled_date).length,
    [selectedSubjectLectures]
  );

  const selectedSubjectHasSplitParts = useMemo(
    () => hasSplitMultiPartLectures(selectedSubjectLectures),
    [selectedSubjectLectures]
  );

  const selectedSubjectHasMultiPartGroups = useMemo(() => {
    if (selectedSubjectLectures.length === 0) return false;
    const nums = new Set(
      selectedSubjectLectures
        .map((l) => l.lecture_number.trim().toLowerCase())
        .filter(Boolean)
    );
    return nums.size > 0 && nums.size < selectedSubjectLectures.length;
  }, [selectedSubjectLectures]);

  function openNewLectureModal() {
    setEditingId(null);
    setFormSubjectId(subjectFilter !== 'all' ? subjectFilter : db.subjects[0]?.id ?? '');
    setFormChapterId('');
    setFormChapterName('');
    setFormLectureNo('');
    setFormPart('');
    setFormTitle('');
    setFormTopic('');
    setFormDurationLabel('');
    setFormDurationMins('');
    setFormScheduledDate('');
    setFormScheduleDay('');
    setFormStatus('pending');
    setFormCompletedDate('');
    setFormRevisionCount('0');
    setFormNotes('');
    setEditModalOpen(true);
  }

  function openEditLectureModal(lec: Lecture) {
    setEditingId(lec.id);
    setFormSubjectId(lec.subject_id);
    setFormChapterId(lec.chapter_id ?? '');
    setFormChapterName(lec.chapter_name);
    setFormLectureNo(lec.lecture_number);
    setFormPart(lec.part);
    setFormTitle(lec.title);
    setFormTopic(lec.topic);
    setFormDurationLabel(lec.duration_label);
    setFormDurationMins(lec.duration_minutes !== null ? String(lec.duration_minutes) : '');
    setFormScheduledDate(lec.scheduled_date ?? '');
    setFormScheduleDay(
      lec.lecture_schedule_day !== null ? String(lec.lecture_schedule_day) : ''
    );
    setFormStatus(lec.status);
    setFormCompletedDate(lec.completed_date ?? '');
    setFormRevisionCount(String(lec.revision_count));
    setFormNotes(lec.notes);
    setEditModalOpen(true);
  }

  async function handleSaveLecture(e: React.FormEvent) {
    e.preventDefault();
    const mins = formDurationMins.trim() === '' ? null : Number(formDurationMins);
    const schedDay = formScheduleDay.trim() === '' ? null : Number(formScheduleDay);
    const revCount = formRevisionCount.trim() === '' ? 0 : Number(formRevisionCount);

    const ok = await dispatch(
      {
        type: 'upsert_lecture',
        payload: {
          id: editingId ?? undefined,
          subject_id: formSubjectId,
          chapter_id: formChapterId || null,
          chapter_name: formChapterName,
          lecture_number: formLectureNo,
          part: formPart,
          title: formTitle,
          topic: formTopic,
          duration_label: formDurationLabel,
          duration_minutes: mins !== null && !Number.isNaN(mins) ? mins : null,
          scheduled_date: formScheduledDate.trim() || null,
          lecture_schedule_day:
            !formScheduledDate.trim() && schedDay !== null && !Number.isNaN(schedDay)
              ? schedDay
              : null,
          status: formStatus,
          completed_date: formStatus === 'completed' ? formCompletedDate.trim() || todayISO : null,
          revision_count: !Number.isNaN(revCount) ? revCount : 0,
          notes: formNotes,
        },
      },
      editingId ? 'Lecture updated ♡' : 'Lecture added ♡'
    );
    if (ok) setEditModalOpen(false);
  }

  async function handleBulkImport(e: React.FormEvent) {
    e.preventDefault();
    if (parsedPreview.length === 0) return;
    const startDay = importStartDay.trim() ? Number(importStartDay) : undefined;
    const ok = await dispatch(
      {
        type: 'bulk_import_lectures',
        payload: {
          subject_id: importSubjectId,
          auto_schedule: importAutoSchedule,
          start_from_day: startDay && !Number.isNaN(startDay) ? startDay : undefined,
          rows: parsedPreview,
        },
      },
      `Imported ${parsedPreview.length} lecture(s) ♡`
    );
    if (ok) {
      setImportRawText('');
      setImportOpen(false);
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Lecture Tracker"
        subtitle="Manage exact lecture numbers, parts, titles & Mon–Sat scheduling. Missing source fields stay blank for editing anytime."
        action={
          <>
            <SoftButton type="button" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" /> Bulk Paste / Import
            </SoftButton>
            <PrimaryButton type="button" onClick={openNewLectureModal}>
              <Plus className="h-4 w-4" /> Add Lecture
            </PrimaryButton>
          </>
        }
      />

      {/* Subject Filter Tabs + Auto-schedule controls */}
      <DiaryCard className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-nowrap overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSubjectFilter('all');
                setChapterFilter('all');
                setVisibleLimit(30);
              }}
              className={`min-h-[38px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                subjectFilter === 'all'
                  ? 'bg-[#1F1917] text-white border-[#1F1917]'
                  : 'bg-[#F5EDE4] text-[#362E2B] border-[#E5D9CE] hover:bg-[#F3EAE2]'
              }`}
            >
              All Subjects ({db.lectures.length})
            </button>
            {db.subjects.map((subj) => {
              const theme = getSubjectTheme(subj.color_key);
              const count = db.lectures.filter((l) => l.subject_id === subj.id).length;
              const active = subjectFilter === subj.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => {
                    setSubjectFilter(subj.id);
                    setChapterFilter('all');
                    setVisibleLimit(30);
                  }}
                  className={`min-h-[38px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                    active
                      ? `${theme.bgBadge} ${theme.border} ring-2 ring-offset-1 ring-[#D8C7B9]`
                      : 'bg-[#FFFDFB] text-[#362E2B] border-[#E5D9CE] hover:bg-[#F5EDE4]'
                  }`}
                >
                  {subj.name} ({count})
                </button>
              );
            })}
          </div>

          {subjectFilter !== 'all' ? (
            <div className="flex flex-wrap items-center gap-2">
              {unscheduledInSubjectCount > 0 ? (
                <SoftButton
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void dispatch(
                      {
                        type: 'auto_schedule_subject',
                        subject_id: subjectFilter,
                        only_unscheduled: true,
                      },
                      'Assigned Mon–Sat dates (grouping multi-part lectures per day) ♡'
                    )
                  }
                >
                  <CalendarClock className="h-4 w-4" /> Auto-Schedule Unscheduled (Mon–Sat)
                </SoftButton>
              ) : null}

              {selectedSubjectHasSplitParts || selectedSubjectHasMultiPartGroups ? (
                <SoftButton
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (
                      selectedSubjectHasSplitParts ||
                      window.confirm(
                        'Re-schedule this entire subject Mon–Sat so all parts of the same Lecture # land on the same day?'
                      )
                    ) {
                      void dispatch(
                        {
                          type: 'auto_schedule_subject',
                          subject_id: subjectFilter,
                          only_unscheduled: false,
                        },
                        'Grouped all lecture parts onto one schedule day per Lecture # ♡'
                      );
                    }
                  }}
                >
                  <CalendarClock className="h-4 w-4" />{' '}
                  {selectedSubjectHasSplitParts
                    ? 'Fix Split Parts (Group Same Lecture #)'
                    : 'Re-Schedule by Lecture # (Mon–Sat)'}
                </SoftButton>
              ) : null}
            </div>
          ) : null}
        </div>

        {subjectFilter !== 'all' && selectedSubjectHasSplitParts ? (
          <div className="mt-3 rounded-2xl bg-[#FCE8EE] border border-[#E3A8BB] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A172D]">
            <span>
              Some multi-part lectures (e.g. Part 1 &amp; Part 2 of the same Lecture #) are currently scheduled on different days.
            </span>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void dispatch(
                  {
                    type: 'auto_schedule_subject',
                    subject_id: subjectFilter,
                    only_unscheduled: false,
                  },
                  'Grouped all lecture parts onto one schedule day per Lecture # ♡'
                )
              }
              className="rounded-xl bg-[#B84A6E] text-white px-3 py-1.5 text-xs font-semibold hover:bg-[#9D3B5B] transition-colors"
            >
              Group Same Lecture Parts Together ♡
            </button>
          </div>
        ) : null}

        {/* Search / Chapter / Status / Sort bar */}
        <div className="mt-3 pt-3 border-t border-[#E2D4C8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="lg:col-span-2 relative">
            <Search className="h-4 w-4 text-[#685A54] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lecture title, number, chapter, topic..."
              className="diary-input w-full pl-9 pr-3 py-2"
            />
          </div>
          <select
            value={chapterFilter}
            onChange={(e) => setChapterFilter(e.target.value)}
            className="diary-input px-3 py-2"
          >
            <option value="all">All Chapters</option>
            {availableChapterNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="diary-input px-3 py-2"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="backlog">Overdue Backlogs Only</option>
            <option value="skipped">Skipped</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="diary-input px-3 py-2"
          >
            <option value="sequence">Sort: Subject Sequence</option>
            <option value="date_asc">Sort: Scheduled Date ↑</option>
            <option value="date_desc">Sort: Scheduled Date ↓</option>
            <option value="status">Sort: Status</option>
          </select>
        </div>
      </DiaryCard>

      {/* Lecture List */}
      {filteredLectures.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="h-5 w-5" />}
          title="No lectures here yet"
          description="Add lectures individually or bulk-paste your Accounts, Law, or Direct Tax coaching schedule. Blank fields are preserved so you can fill them in anytime."
          action={
            <div className="flex flex-wrap gap-2 justify-center">
              <SoftButton type="button" onClick={() => setImportOpen(true)}>
                <FileSpreadsheet className="h-4 w-4" /> Bulk Paste Schedule
              </SoftButton>
              <PrimaryButton type="button" onClick={openNewLectureModal}>
                <Plus className="h-4 w-4" /> Add Lecture
              </PrimaryButton>
            </div>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {visibleLectures.map((lec) => {
            const subj = subjectsById.get(lec.subject_id);
            const theme = getSubjectTheme(subj?.color_key);
            const backlog = isLectureBacklog(lec, todayISO);
            const calDay = lec.scheduled_date
              ? getCalendarDayNumber(lec.scheduled_date, db.settings.calendar_start_date)
              : null;

            return (
              <motion.div
                key={lec.id}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.15 }}
                className={`diary-card p-3.5 sm:p-4 transition-shadow hover:shadow-md ${
                  backlog ? 'border-[#E3A8BB] bg-[#FFF9FA]' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <AnimatedLectureCheckbox
                      checked={lec.status === 'completed'}
                      ariaLabel="Toggle lecture completion"
                      onToggle={() =>
                        void dispatch(
                          {
                            type: 'set_lecture_status',
                            id: lec.id,
                            status: lec.status === 'completed' ? 'pending' : 'completed',
                            completed_date: lec.status === 'completed' ? null : todayISO,
                          },
                          lec.status === 'completed'
                            ? 'Lecture marked pending.'
                            : 'Lecture completed (original schedule date preserved) ♡'
                        )
                      }
                    />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <SubjectIllustration colorKey={subj?.color_key} size={22} />
                        <SubjectBadge subject={subj} size="xs" />
                        <span className="text-[11px] font-medium text-[#5A4D48]">
                          Seq #{lec.sequence_order}
                        </span>
                        {lec.lecture_number ? (
                          <span className="rounded-md bg-[#F2E7DC] border border-[#CDB9A8] px-2 py-0.5 text-[11px] font-semibold text-[#2D2522]">
                            Lec {lec.lecture_number}
                            {lec.part ? ` • ${lec.part}` : ''}
                          </span>
                        ) : lec.part ? (
                          <span className="rounded-md bg-[#F2E7DC] border border-[#CDB9A8] px-2 py-0.5 text-[11px] font-semibold text-[#2D2522]">
                            {lec.part}
                          </span>
                        ) : null}
                        {backlog ? (
                          <span className="rounded-full bg-[#F7CEDB] text-[#6E1F39] px-2 py-0.5 text-[10px] font-semibold">
                            Backlog
                          </span>
                        ) : null}
                      </div>

                      <p
                        className={`text-sm sm:text-base font-medium ${
                          lec.status === 'completed'
                            ? 'line-through text-[#5A4D48]'
                            : 'text-[#1F1917]'
                        }`}
                      >
                        {lec.title || (
                          <span className="italic text-[#685A54]">
                            Blank title — click Edit to fill from source
                          </span>
                        )}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#524642]">
                        {lec.chapter_name ? (
                          <span className={`font-medium ${theme.textMuted}`}>
                            {lec.chapter_name}
                          </span>
                        ) : null}
                        {lec.topic ? <span>Topic: {lec.topic}</span> : null}
                        {lec.duration_label || lec.duration_minutes ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {lec.duration_label || `${lec.duration_minutes}m`}
                          </span>
                        ) : null}
                        {lec.scheduled_date ? (
                          <span>
                            Sched: <strong>{formatShortDate(lec.scheduled_date)}</strong>
                            {calDay ? ` (Cal D${calDay})` : ''}
                            {isSunday(lec.scheduled_date)
                              ? ' • Sunday Class (No Lec Day increment)'
                              : lec.lecture_schedule_day
                                ? ` • Lec Day ${lec.lecture_schedule_day}`
                                : ''}
                          </span>
                        ) : (
                          <span className="italic">Unscheduled</span>
                        )}
                        {lec.notes ? <span>• {lec.notes}</span> : null}
                        {lec.completed_date ? (
                          <span className="text-[#1D4224]">
                            Watched: {formatShortDate(lec.completed_date)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E2D4C8]/70">
                    <select
                      value={lec.status}
                      onChange={(e) =>
                        void dispatch(
                          {
                            type: 'set_lecture_status',
                            id: lec.id,
                            status: e.target.value as LectureStatus,
                            completed_date:
                              e.target.value === 'completed' ? todayISO : null,
                          },
                          'Status updated ♡'
                        )
                      }
                      aria-label="Lecture status"
                      className={`min-h-[40px] flex-1 sm:flex-none rounded-xl border px-2.5 py-1 text-xs font-semibold ${
                        STATUS_BADGES[lec.status]
                      }`}
                    >
                      {Object.entries(STATUS_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => openEditLectureModal(lec)}
                      aria-label="Edit lecture"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F2E7DC] hover:bg-[#EFE4DA] border border-[#CDB9A8] flex items-center justify-center text-[#362E2B]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Delete this lecture record?')) {
                          void dispatch({ type: 'delete_lecture', id: lec.id }, 'Lecture deleted.');
                        }
                      }}
                      aria-label="Delete lecture"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-[#FCE8EE] hover:bg-[#F7CEDB] border border-[#E3A8BB] flex items-center justify-center text-[#6E1F39]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}

          {filteredLectures.length > visibleLectures.length ? (
            <div className="diary-card p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-[#524642]">
                Showing <strong>{visibleLectures.length}</strong> of{' '}
                <strong>{filteredLectures.length}</strong> lectures
              </p>
              <div className="flex flex-wrap gap-2">
                <SoftButton
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 30)}
                >
                  Show 30 More
                </SoftButton>
                <PrimaryButton
                  type="button"
                  onClick={() => setVisibleLimit(filteredLectures.length)}
                >
                  Show All ({filteredLectures.length})
                </PrimaryButton>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Add / Edit Lecture Modal */}
      <Modal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={editingId ? 'Edit Lecture Record' : 'Add Lecture'}
        subtitle="Leave unknown fields blank. Mon–Sat scheduling automatically skips Sundays."
      >
        <form onSubmit={handleSaveLecture} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Subject</label>
              <select
                value={formSubjectId}
                onChange={(e) => {
                  setFormSubjectId(e.target.value);
                  setFormChapterId('');
                }}
                className="diary-input w-full px-3 py-2"
              >
                {db.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Link Existing Chapter (optional)
              </label>
              <select
                value={formChapterId}
                onChange={(e) => {
                  setFormChapterId(e.target.value);
                  const ch = subjectChapters.find((c) => c.id === e.target.value);
                  if (ch) setFormChapterName(ch.name);
                }}
                className="diary-input w-full px-3 py-2"
              >
                <option value="">None / Custom text</option>
                {subjectChapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.chapter_number ? `${c.chapter_number} — ` : ''}
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Lecture No.
              </label>
              <input
                type="text"
                value={formLectureNo}
                onChange={(e) => setFormLectureNo(e.target.value)}
                placeholder="e.g. 12"
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Part</label>
              <input
                type="text"
                value={formPart}
                onChange={(e) => setFormPart(e.target.value)}
                placeholder="e.g. Part 1"
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Duration Label
              </label>
              <input
                type="text"
                value={formDurationLabel}
                onChange={(e) => setFormDurationLabel(e.target.value)}
                placeholder="e.g. 2h 15m"
                className="diary-input w-full px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">
              Exact Lecture Title
            </label>
            <input
              type="text"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="Verbatim title from coaching schedule (or leave blank)"
              className="diary-input w-full px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Chapter Name
              </label>
              <input
                type="text"
                value={formChapterName}
                onChange={(e) => setFormChapterName(e.target.value)}
                placeholder="Chapter name (optional)"
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Topic</label>
              <input
                type="text"
                value={formTopic}
                onChange={(e) => setFormTopic(e.target.value)}
                placeholder="Topic covered (optional)"
                className="diary-input w-full px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Scheduled Date (Mon–Sat)
              </label>
              <input
                type="date"
                value={formScheduledDate}
                onChange={(e) => setFormScheduledDate(e.target.value)}
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Or Lecture Day #
              </label>
              <input
                type="number"
                min="1"
                disabled={Boolean(formScheduledDate)}
                value={formScheduleDay}
                onChange={(e) => setFormScheduleDay(e.target.value)}
                placeholder="e.g. 1"
                className="diary-input w-full px-3 py-2 disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Duration (mins)
              </label>
              <input
                type="number"
                min="0"
                value={formDurationMins}
                onChange={(e) => setFormDurationMins(e.target.value)}
                placeholder="e.g. 135"
                className="diary-input w-full px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Status</label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as LectureStatus)}
                className="diary-input w-full px-3 py-2"
              >
                {Object.entries(STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Watched / Completed Date
              </label>
              <input
                type="date"
                value={formCompletedDate}
                onChange={(e) => setFormCompletedDate(e.target.value)}
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Revision Count
              </label>
              <input
                type="number"
                min="0"
                value={formRevisionCount}
                onChange={(e) => setFormRevisionCount(e.target.value)}
                className="diary-input w-full px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">Notes</label>
            <textarea
              rows={2}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              placeholder="Optional lecture notes or timestamps..."
              className="diary-input w-full px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SoftButton type="button" onClick={() => setEditModalOpen(false)}>
              Cancel
            </SoftButton>
            <PrimaryButton type="submit" disabled={saving}>
              {editingId ? 'Save Changes' : 'Add Lecture'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Bulk Paste / Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk Paste / Import Schedule"
        subtitle="Paste rows from your Accounts screenshots, Law schedule, or Direct Tax schedule. Missing fields stay blank."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleBulkImport} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Subject</label>
              <select
                value={importSubjectId}
                onChange={(e) => setImportSubjectId(e.target.value)}
                className="diary-input w-full px-3 py-2"
              >
                {db.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Start from Lecture Day #
              </label>
              <input
                type="number"
                min="1"
                value={importStartDay}
                onChange={(e) => setImportStartDay(e.target.value)}
                placeholder="Auto (next available)"
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2D2522] cursor-pointer">
                <input
                  type="checkbox"
                  checked={importAutoSchedule}
                  onChange={(e) => setImportAutoSchedule(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#B84A6E]"
                />
                Auto-assign Mon–Sat dates
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">
              Paste lines (supports pipe `|`, tab, or CSV columns: `Lec No | Part | Title | Chapter | Duration | YYYY-MM-DD`)
            </label>
            <textarea
              rows={7}
              value={importRawText}
              onChange={(e) => setImportRawText(e.target.value)}
              placeholder={`Example:\n1 | Part 1 | Exact Lecture Title | Chapter Name | 2h 10m\n2 | | Exact Lecture Title | Chapter Name | 1h 55m`}
              className="diary-input w-full px-3 py-2.5 font-mono text-xs"
            />
          </div>

          {parsedPreview.length > 0 ? (
            <div className="rounded-2xl bg-[#F5EDE4] border border-[#D8C7B9] p-3">
              <p className="text-xs font-semibold text-[#2D2522] mb-2">
                Preview: {parsedPreview.length} row(s) ready to import
              </p>
              <div className="max-h-36 overflow-y-auto space-y-1 text-xs text-[#423834]">
                {parsedPreview.slice(0, 12).map((row, idx) => (
                  <div key={idx} className="truncate">
                    #{idx + 1}: {row.lecture_number ? `Lec ${row.lecture_number} ` : ''}
                    {row.part ? `(${row.part}) ` : ''}
                    <strong>{row.title || '[Blank title]'}</strong>
                    {row.chapter_name ? ` — ${row.chapter_name}` : ''}
                    {row.duration_label ? ` [${row.duration_label}]` : ''}
                  </div>
                ))}
                {parsedPreview.length > 12 ? (
                  <p className="italic">...and {parsedPreview.length - 12} more</p>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <SoftButton type="button" onClick={() => setImportOpen(false)}>
              Cancel
            </SoftButton>
            <PrimaryButton type="submit" disabled={saving || parsedPreview.length === 0}>
              Import {parsedPreview.length} Lecture(s)
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
