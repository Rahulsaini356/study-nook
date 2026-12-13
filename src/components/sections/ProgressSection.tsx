'use client';

import React, { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  formatMinutesToDuration,
  formatShortDate,
  isLectureBacklog,
} from '@/lib/date-utils';
import { exportLecturesCsv } from '@/lib/export-utils';
import { getSubjectTheme } from '@/lib/subject-theme';
import { useStudyNook } from '../StudyNookProvider';
import { DiaryCard, ProgressBar, SectionHeader, SoftButton, SubjectBadge } from '../ui';

export function ProgressSection() {
  const { db, todayISO, backlogs, subjectsById } = useStudyNook();

  const stats = useMemo(() => {
    const total = db.lectures.length;
    const completed = db.lectures.filter((l) => l.status === 'completed').length;
    const inProgress = db.lectures.filter((l) => l.status === 'in_progress').length;
    const skipped = db.lectures.filter((l) => l.status === 'skipped').length;
    const totalMins = db.lectures.reduce((acc, l) => acc + (l.duration_minutes ?? 0), 0);
    const doneMins = db.lectures
      .filter((l) => l.status === 'completed')
      .reduce((acc, l) => acc + (l.duration_minutes ?? 0), 0);

    const tasksDone = db.weekly_tasks.filter((t) => t.is_completed).length;
    const doubtsResolved = db.doubts.filter((d) => d.status === 'resolved').length;
    const loggedHours = db.daily_logs.reduce((acc, d) => acc + (d.study_hours ?? 0), 0);

    return {
      total,
      completed,
      inProgress,
      skipped,
      totalMins,
      doneMins,
      pct: total > 0 ? Math.round((completed / total) * 100) : 0,
      tasksDone,
      tasksTotal: db.weekly_tasks.length,
      doubtsResolved,
      doubtsTotal: db.doubts.length,
      loggedHours,
    };
  }, [db]);

  const completedTests = useMemo(
    () =>
      db.schedule_updates
        .filter((u) => u.status === 'completed' || u.score)
        .sort((a, b) => b.event_date.localeCompare(a.event_date)),
    [db.schedule_updates]
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Progress Report"
        subtitle="Combined and subject-wise academic progress across lectures, chapters, backlogs, doubts, and tests."
        action={
          <div className="no-print flex flex-wrap gap-2">
            <SoftButton
              type="button"
              onClick={() => exportLecturesCsv(db, todayISO)}
            >
              <Download className="h-4 w-4" /> Export Lectures CSV
            </SoftButton>
            <SoftButton type="button" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print Report
            </SoftButton>
          </div>
        }
      />

      {/* Combined Summary */}
      <DiaryCard>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="font-diary text-xl font-semibold text-[#1F1917]">
              Combined CA Intermediate Progress
            </h3>
            <p className="text-xs text-[#524642]">
              {stats.completed} of {stats.total} lectures completed •{' '}
              {formatMinutesToDuration(stats.doneMins)} watched of{' '}
              {formatMinutesToDuration(stats.totalMins)}
            </p>
          </div>
          <span className="text-3xl font-bold text-[#6E1F39]">
            {stats.pct}%
          </span>
        </div>
        <ProgressBar
          value={stats.completed}
          max={stats.total}
          colorClass="bg-[#B84A6E]"
          trackClass="bg-[#F9E4EA]"
          heightClass="h-3.5"
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-[#E2D4C8]">
          <div>
            <p className="text-xs text-[#524642]">Active Backlogs</p>
            <p className="text-xl font-bold text-[#6E1F39]">{backlogs.length}</p>
          </div>
          <div>
            <p className="text-xs text-[#524642]">Weekly Tasks Done</p>
            <p className="text-xl font-bold text-[#17361D]">
              {stats.tasksDone} / {stats.tasksTotal}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#524642]">Doubts Resolved</p>
            <p className="text-xl font-bold text-[#4E3972]">
              {stats.doubtsResolved} / {stats.doubtsTotal}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#524642]">Logged Study Hours</p>
            <p className="text-xl font-bold text-[#1F1917]">
              {stats.loggedHours.toFixed(1)} hrs
            </p>
          </div>
        </div>
      </DiaryCard>

      {/* Subject-Wise Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {db.subjects.map((subj) => {
          const theme = getSubjectTheme(subj.color_key);
          const lecs = db.lectures.filter((l) => l.subject_id === subj.id);
          const done = lecs.filter((l) => l.status === 'completed').length;
          const subjBacklogs = lecs.filter((l) => isLectureBacklog(l, todayISO)).length;
          const chaps = db.chapters.filter((c) => c.subject_id === subj.id);
          const chapsDone = chaps.filter((c) => c.status === 'completed').length;
          const openDoubts = db.doubts.filter(
            (d) => d.subject_id === subj.id && d.status !== 'resolved'
          ).length;
          const totalMins = lecs.reduce((a, l) => a + (l.duration_minutes ?? 0), 0);
          const doneMins = lecs
            .filter((l) => l.status === 'completed')
            .reduce((a, l) => a + (l.duration_minutes ?? 0), 0);
          const pct = lecs.length > 0 ? Math.round((done / lecs.length) * 100) : 0;

          return (
            <DiaryCard key={subj.id} className={`border ${theme.border} ${theme.bgCard}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className={`font-diary text-lg font-semibold ${theme.text}`}>
                  {subj.name}
                </h3>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${theme.bgBadge}`}>
                  {pct}%
                </span>
              </div>
              <ProgressBar
                value={done}
                max={lecs.length}
                colorClass={theme.progressBar}
                trackClass={theme.progressTrack}
              />
              <div className={`mt-4 space-y-1.5 text-xs ${theme.textMuted}`}>
                <div className="flex justify-between">
                  <span>Lectures</span>
                  <strong className={theme.text}>
                    {done} / {lecs.length}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Duration Watched</span>
                  <strong className={theme.text}>
                    {formatMinutesToDuration(doneMins)} / {formatMinutesToDuration(totalMins)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Chapters Completed</span>
                  <strong className={theme.text}>
                    {chapsDone} / {chaps.length}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Pending Backlogs</span>
                  <strong className={theme.text}>{subjBacklogs}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Open Doubts</span>
                  <strong className={theme.text}>{openDoubts}</strong>
                </div>
              </div>
            </DiaryCard>
          );
        })}
      </div>

      {/* Test & Mock Results */}
      <DiaryCard>
        <h3 className="font-diary text-xl font-semibold text-[#1F1917] mb-3">
          Tests & Schedule Update Performance
        </h3>
        {completedTests.length === 0 ? (
          <p className="text-sm text-[#524642]">
            No completed Sunday tests or mock exam scores recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#D8C7B9] text-xs text-[#5A4D48]">
                  <th className="py-2 pr-3 font-semibold">Date</th>
                  <th className="py-2 pr-3 font-semibold">Subject</th>
                  <th className="py-2 pr-3 font-semibold">Test / Session</th>
                  <th className="py-2 font-semibold">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4ECE5]">
                {completedTests.map((t) => {
                  const subj = t.subject_id ? subjectsById.get(t.subject_id) : null;
                  return (
                    <tr key={t.id}>
                      <td className="py-2.5 pr-3 text-xs text-[#524642]">
                        {formatShortDate(t.event_date)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <SubjectBadge subject={subj} size="xs" />
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-[#1F1917]">{t.title}</td>
                      <td className="py-2.5 font-semibold text-[#17361D]">
                        {t.score || 'Completed'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </DiaryCard>
    </div>
  );
}
