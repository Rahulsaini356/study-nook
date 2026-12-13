'use client';

import React, { useState } from 'react';
import { BookOpen, Edit3, Layers, Plus, Trash2 } from 'lucide-react';
import { formatShortDate, isLectureBacklog } from '@/lib/date-utils';
import { getSubjectTheme } from '@/lib/subject-theme';
import type { Chapter, ChapterStatus, Subject } from '@/types/study-nook';
import { SubjectIllustration } from '../DiaryMotifs';
import { useStudyNook } from '../StudyNookProvider';
import {
  DiaryCard,
  EmptyState,
  Modal,
  PrimaryButton,
  ProgressBar,
  SectionHeader,
  SoftButton,
} from '../ui';

export function SubjectsSection() {
  const { db, todayISO, dispatch, saving } = useStudyNook();

  // Edit Subject Modal
  const [subjModalOpen, setSubjModalOpen] = useState(false);
  const [editSubj, setEditSubj] = useState<Subject | null>(null);
  const [subjStartDate, setSubjStartDate] = useState('2026-11-16');
  const [subjFaculty, setSubjFaculty] = useState('');
  const [subjNotes, setSubjNotes] = useState('');

  // Add/Edit Chapter Modal
  const [chapModalOpen, setChapModalOpen] = useState(false);
  const [chapId, setChapId] = useState<string | null>(null);
  const [chapSubjId, setChapSubjId] = useState(db.subjects[0]?.id ?? '');
  const [chapNumber, setChapNumber] = useState('');
  const [chapName, setChapName] = useState('');
  const [chapTargetLecs, setChapTargetLecs] = useState('');
  const [chapStatus, setChapStatus] = useState<ChapterStatus>('not_started');
  const [chapNotes, setChapNotes] = useState('');

  function openEditSubject(subj: Subject) {
    setEditSubj(subj);
    setSubjStartDate(subj.schedule_start_date);
    setSubjFaculty(subj.faculty);
    setSubjNotes(subj.notes);
    setSubjModalOpen(true);
  }

  function openNewChapter(subjectId: string) {
    setChapId(null);
    setChapSubjId(subjectId);
    setChapNumber('');
    setChapName('');
    setChapTargetLecs('');
    setChapStatus('not_started');
    setChapNotes('');
    setChapModalOpen(true);
  }

  function openEditChapter(chap: Chapter) {
    setChapId(chap.id);
    setChapSubjId(chap.subject_id);
    setChapNumber(chap.chapter_number);
    setChapName(chap.name);
    setChapTargetLecs(chap.target_lectures !== null ? String(chap.target_lectures) : '');
    setChapStatus(chap.status);
    setChapNotes(chap.notes);
    setChapModalOpen(true);
  }

  async function handleSaveSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!editSubj) return;
    const ok = await dispatch(
      {
        type: 'update_subject',
        id: editSubj.id,
        payload: {
          schedule_start_date: subjStartDate,
          faculty: subjFaculty,
          notes: subjNotes,
        },
      },
      `${editSubj.name} updated ♡`
    );
    if (ok) setSubjModalOpen(false);
  }

  async function handleSaveChapter(e: React.FormEvent) {
    e.preventDefault();
    const targetNum = chapTargetLecs.trim() === '' ? null : Number(chapTargetLecs);
    const ok = await dispatch(
      {
        type: 'upsert_chapter',
        payload: {
          id: chapId ?? undefined,
          subject_id: chapSubjId,
          chapter_number: chapNumber,
          name: chapName,
          target_lectures:
            targetNum !== null && !Number.isNaN(targetNum) ? targetNum : null,
          status: chapStatus,
          notes: chapNotes,
        },
      },
      chapId ? 'Chapter updated ♡' : 'Chapter added ♡'
    );
    if (ok) setChapModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Subjects & Chapters"
        subtitle="Advanced Accounting (Lavender), Law (Blush Pink), and Direct Tax (Sage Green). Add exact chapters from your source schedules."
      />

      <div className="space-y-5">
        {db.subjects.map((subj) => {
          const theme = getSubjectTheme(subj.color_key);
          const chapters = db.chapters
            .filter((c) => c.subject_id === subj.id)
            .sort((a, b) => a.sort_order - b.sort_order);
          const lectures = db.lectures.filter((l) => l.subject_id === subj.id);
          const completedLecs = lectures.filter((l) => l.status === 'completed').length;
          const backlogsCount = lectures.filter((l) => isLectureBacklog(l, todayISO)).length;
          const pct =
            lectures.length > 0 ? Math.round((completedLecs / lectures.length) * 100) : 0;

          return (
            <DiaryCard key={subj.id} className={`border ${theme.border} ${theme.bgCard}`}>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-black/5">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SubjectIllustration colorKey={subj.color_key} size={32} />
                    <h3 className={`font-diary text-2xl font-semibold ${theme.text}`}>
                      {subj.name}
                    </h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${theme.bgBadge}`}>
                      {theme.label}
                    </span>
                  </div>
                  <p className={`text-xs mt-1 ${theme.textMuted}`}>
                    Lecture Schedule Start: <strong>{formatShortDate(subj.schedule_start_date)}</strong>
                    {subj.faculty ? ` • Faculty: ${subj.faculty}` : ''}
                    {` • ${lectures.length} lectures (${completedLecs} done, ${backlogsCount} backlog)`}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <SoftButton type="button" onClick={() => openEditSubject(subj)}>
                    <Edit3 className="h-4 w-4" /> Subject Settings
                  </SoftButton>
                  <PrimaryButton type="button" onClick={() => openNewChapter(subj.id)}>
                    <Plus className="h-4 w-4" /> Add Chapter
                  </PrimaryButton>
                </div>
              </div>

              <div className="mt-3 mb-4">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className={theme.textMuted}>Overall Lecture Completion</span>
                  <span className={`font-semibold ${theme.text}`}>{pct}%</span>
                </div>
                <ProgressBar
                  value={completedLecs}
                  max={lectures.length}
                  colorClass={theme.progressBar}
                  trackClass={theme.progressTrack}
                />
              </div>

              {chapters.length === 0 ? (
                <EmptyState
                  icon={<Layers className="h-5 w-5" />}
                  title={`No chapters added for ${subj.name} yet`}
                  description="Chapters are never pre-invented. Add chapter names directly from your coaching schedule or textbook."
                  action={
                    <SoftButton type="button" onClick={() => openNewChapter(subj.id)}>
                      <Plus className="h-4 w-4" /> Add First Chapter
                    </SoftButton>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {chapters.map((chap) => {
                    const chapLecs = lectures.filter(
                      (l) =>
                        l.chapter_id === chap.id ||
                        (l.chapter_name &&
                          l.chapter_name.toLowerCase() === chap.name.toLowerCase())
                    );
                    const chapDone = chapLecs.filter((l) => l.status === 'completed').length;
                    const chapTotal = chapLecs.length || chap.target_lectures || 0;

                    return (
                      <div
                        key={chap.id}
                        className="rounded-2xl bg-[#FFFDFB] border border-[#D8C7B9] p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#5A4D48]">
                              {chap.chapter_number ? `Chapter ${chap.chapter_number}` : 'Chapter'} •{' '}
                              <span className="capitalize">{chap.status.replace('_', ' ')}</span>
                            </p>
                            <p className="text-sm font-semibold text-[#1F1917] mt-0.5">
                              {chap.name}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditChapter(chap)}
                              aria-label="Edit chapter"
                              className="h-8 w-8 rounded-lg hover:bg-[#F5EDE6] flex items-center justify-center text-[#362E2B]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete chapter "${chap.name}"?`)) {
                                  void dispatch(
                                    { type: 'delete_chapter', id: chap.id },
                                    'Chapter deleted.'
                                  );
                                }
                              }}
                              aria-label="Delete chapter"
                              className="h-8 w-8 rounded-lg hover:bg-[#FCE8EE] flex items-center justify-center text-[#6E1F39]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] text-[#524642] mb-1">
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="h-3 w-3" /> {chapDone} / {chapTotal} lectures
                            </span>
                            {chapTotal > 0 ? (
                              <span>{Math.round((chapDone / chapTotal) * 100)}%</span>
                            ) : null}
                          </div>
                          <ProgressBar
                            value={chapDone}
                            max={chapTotal}
                            colorClass={theme.progressBar}
                            trackClass={theme.progressTrack}
                            heightClass="h-1.5"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </DiaryCard>
          );
        })}
      </div>

      {/* Subject Settings Modal */}
      <Modal
        open={subjModalOpen}
        onClose={() => setSubjModalOpen(false)}
        title={editSubj ? `${editSubj.name} Settings` : 'Subject Settings'}
        subtitle="Each subject maintains its own Mon–Sat lecture sequence starting from its start date."
      >
        <form onSubmit={handleSaveSubject} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">
              Subject Lecture Schedule Start Date
            </label>
            <input
              type="date"
              required
              value={subjStartDate}
              onChange={(e) => setSubjStartDate(e.target.value)}
              className="diary-input w-full px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">
              Faculty / Coaching Batch (optional)
            </label>
            <input
              type="text"
              value={subjFaculty}
              onChange={(e) => setSubjFaculty(e.target.value)}
              placeholder="Leave blank if not needed"
              className="diary-input w-full px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">
              Subject Notes
            </label>
            <textarea
              rows={3}
              value={subjNotes}
              onChange={(e) => setSubjNotes(e.target.value)}
              className="diary-input w-full px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SoftButton type="button" onClick={() => setSubjModalOpen(false)}>
              Cancel
            </SoftButton>
            <PrimaryButton type="submit" disabled={saving}>
              Save Subject
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Chapter Add / Edit Modal */}
      <Modal
        open={chapModalOpen}
        onClose={() => setChapModalOpen(false)}
        title={chapId ? 'Edit Chapter' : 'Add Chapter'}
      >
        <form onSubmit={handleSaveChapter} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Chapter No.
              </label>
              <input
                type="text"
                value={chapNumber}
                onChange={(e) => setChapNumber(e.target.value)}
                placeholder="e.g. Ch 1"
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Exact Chapter Name
              </label>
              <input
                type="text"
                required
                value={chapName}
                onChange={(e) => setChapName(e.target.value)}
                placeholder="Enter exact chapter name..."
                className="diary-input w-full px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Target Lectures (optional)
              </label>
              <input
                type="number"
                min="0"
                value={chapTargetLecs}
                onChange={(e) => setChapTargetLecs(e.target.value)}
                className="diary-input w-full px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">Status</label>
              <select
                value={chapStatus}
                onChange={(e) => setChapStatus(e.target.value as ChapterStatus)}
                className="diary-input w-full px-3 py-2"
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#423834] mb-1">Notes</label>
            <textarea
              rows={2}
              value={chapNotes}
              onChange={(e) => setChapNotes(e.target.value)}
              className="diary-input w-full px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SoftButton type="button" onClick={() => setChapModalOpen(false)}>
              Cancel
            </SoftButton>
            <PrimaryButton type="submit" disabled={saving}>
              {chapId ? 'Save Chapter' : 'Add Chapter'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
