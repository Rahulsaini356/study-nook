'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import {
  formatShortDate,
  getBacklogDaysOverdue,
  getCalendarDayNumber,
} from '@/lib/date-utils';
import { getSubjectTheme } from '@/lib/subject-theme';
import { useStudyNook } from '../StudyNookProvider';
import {
  DiaryCard,
  EmptyState,
  PrimaryButton,
  SectionHeader,
  SubjectBadge,
} from '../ui';

export function BacklogsSection() {
  const { db, backlogs, todayISO, subjectsById, dispatch, saving } = useStudyNook();
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'oldest' | 'newest' | 'subject'>('oldest');

  const filtered = useMemo(() => {
    const list = backlogs.filter((l) =>
      subjectFilter === 'all' ? true : l.subject_id === subjectFilter
    );
    return list.sort((a, b) => {
      if (sortBy === 'newest') {
        return (b.scheduled_date ?? '').localeCompare(a.scheduled_date ?? '');
      }
      if (sortBy === 'subject') {
        const sA = subjectsById.get(a.subject_id)?.sort_order ?? 99;
        const sB = subjectsById.get(b.subject_id)?.sort_order ?? 99;
        return sA - sB || (a.scheduled_date ?? '').localeCompare(b.scheduled_date ?? '');
      }
      return (a.scheduled_date ?? '').localeCompare(b.scheduled_date ?? '');
    });
  }, [backlogs, subjectFilter, sortBy, subjectsById]);

  const clearedBacklogsCount = useMemo(
    () =>
      db.lectures.filter(
        (l) =>
          l.status === 'completed' &&
          l.scheduled_date &&
          l.completed_date &&
          l.completed_date > l.scheduled_date
      ).length,
    [db.lectures]
  );

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Backlogs"
        subtitle="Automatically identified from past Mon–Sat scheduled dates that are still pending or in progress."
      />

      {/* Guarantee Banner */}
      <div className="rounded-2xl bg-[#EFF5EF] border border-[#CFE0CC] px-4 py-3 flex items-start gap-3 text-xs sm:text-sm text-[#17361D]">
        <ShieldCheck className="h-5 w-5 shrink-0 text-[#5C7A61] mt-0.5" />
        <div>
          <p className="font-semibold">Original Schedule Protection Active</p>
          <p className="text-xs text-[#4C6D51] mt-0.5">
            Completing a backlog records today as your watched date while preserving its original scheduled date. Future lectures are never shifted.
          </p>
        </div>
      </div>

      {/* Summary & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <DiaryCard className="p-4">
          <p className="text-xs font-medium text-[#524642]">Active Backlogs</p>
          <p className="text-2xl font-bold text-[#6E1F39] mt-1">
            {backlogs.length}
          </p>
        </DiaryCard>
        <DiaryCard className="p-4">
          <p className="text-xs font-medium text-[#524642]">Backlogs Cleared</p>
          <p className="text-2xl font-bold text-[#17361D] mt-1">
            {clearedBacklogsCount}
          </p>
        </DiaryCard>
        <DiaryCard className="p-4 flex flex-col justify-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="diary-input px-3 py-2 text-xs"
          >
            <option value="oldest">Oldest Backlog First</option>
            <option value="newest">Most Recent Backlog First</option>
            <option value="subject">Group by Subject</option>
          </select>
        </DiaryCard>
      </div>

      {/* Quick Subject Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubjectFilter('all')}
          className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
            subjectFilter === 'all'
              ? 'bg-[#1F1917] text-white border-[#1F1917]'
              : 'bg-[#FFFFFF] text-[#423834] border-[#D8C7B9] hover:bg-[#F5EDE4]'
          }`}
        >
          All Subjects ({backlogs.length})
        </button>
        {db.subjects.map((subj) => {
          const count = backlogs.filter((b) => b.subject_id === subj.id).length;
          const theme = getSubjectTheme(subj.color_key);
          const active = subjectFilter === subj.id;
          return (
            <button
              key={subj.id}
              type="button"
              onClick={() => setSubjectFilter(subj.id)}
              className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                active
                  ? `${theme.bgBadge} ring-2 ring-[#E3A8BB]`
                  : 'bg-[#FFFFFF] text-[#423834] border-[#D8C7B9] hover:bg-[#F5EDE4]'
              }`}
            >
              {subj.name} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-5 w-5 text-[#4E8956]" />}
          title="Zero active backlogs ♡"
          description="You are completely caught up on all scheduled lectures up to today."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((lec) => {
            const subj = subjectsById.get(lec.subject_id);
            const theme = getSubjectTheme(subj?.color_key);
            const daysOverdue = getBacklogDaysOverdue(lec, todayISO);
            const calDay = lec.scheduled_date
              ? getCalendarDayNumber(lec.scheduled_date, db.settings.calendar_start_date)
              : null;

            return (
              <div
                key={lec.id}
                className={`diary-card p-4 border-l-4 ${theme.border} flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <SubjectBadge subject={subj} size="xs" />
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F7CEDB] text-[#6E1F39] px-2.5 py-0.5 text-[11px] font-semibold">
                      <AlertCircle className="h-3 w-3" /> {daysOverdue}d overdue
                    </span>
                    {lec.lecture_number ? (
                      <span className="text-xs font-semibold text-[#362E2B]">
                        Lec {lec.lecture_number}
                        {lec.part ? ` (${lec.part})` : ''}
                      </span>
                    ) : null}
                  </div>

                  <p className="text-sm sm:text-base font-medium text-[#1F1917]">
                    {lec.title || 'Untitled lecture slot'}
                  </p>

                  <p className="text-xs text-[#524642] mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      Original Schedule: <strong>{formatShortDate(lec.scheduled_date)}</strong>
                      {calDay ? ` (Cal Day ${calDay})` : ''}
                      {lec.lecture_schedule_day ? ` • Lec Day ${lec.lecture_schedule_day}` : ''}
                    </span>
                    {lec.chapter_name ? <span>• {lec.chapter_name}</span> : null}
                    {lec.duration_label ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {lec.duration_label}
                      </span>
                    ) : null}
                  </p>
                </div>

                <PrimaryButton
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void dispatch(
                      {
                        type: 'set_lecture_status',
                        id: lec.id,
                        status: 'completed',
                        completed_date: todayISO,
                      },
                      'Backlog cleared! Original scheduled date preserved ♡'
                    )
                  }
                  className="shrink-0"
                >
                  <CheckCircle2 className="h-4 w-4" /> Complete Backlog
                </PrimaryButton>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
