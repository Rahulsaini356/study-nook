'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  addDaysISO,
  formatReadableDate,
  getCalendarDayNumber,
  getLectureScheduleDayNumber,
  isSunday,
  isValidISODate,
} from '@/lib/date-utils';
import { getSubjectTheme } from '@/lib/subject-theme';
import type { DailyLog } from '@/types/study-nook';
import { AnimatedLectureCheckbox } from '../AnimatedLectureCheckbox';
import { SubjectIllustration } from '../DiaryMotifs';
import { useStudyNook } from '../StudyNookProvider';
import {
  DiaryCard,
  EmptyState,
  PrimaryButton,
  SectionHeader,
  SoftButton,
  SubjectBadge,
} from '../ui';

function DailyLogForm({
  selectedDate,
  existingLog,
}: {
  selectedDate: string;
  existingLog?: DailyLog;
}) {
  const { dispatch, saving } = useStudyNook();
  const [mood, setMood] = useState(existingLog?.mood ?? '');
  const [studyHours, setStudyHours] = useState(
    existingLog?.study_hours !== null && existingLog?.study_hours !== undefined
      ? String(existingLog.study_hours)
      : ''
  );
  const [planSummary, setPlanSummary] = useState(existingLog?.plan_summary ?? '');
  const [reflection, setReflection] = useState(existingLog?.reflection ?? '');

  async function handleSaveLog(e: React.FormEvent) {
    e.preventDefault();
    const parsedHours = studyHours.trim() === '' ? null : Number(studyHours);
    await dispatch(
      {
        type: 'upsert_daily_log',
        payload: {
          log_date: selectedDate,
          mood,
          study_hours: Number.isNaN(parsedHours) ? null : parsedHours,
          plan_summary: planSummary,
          reflection,
        },
      },
      'Daily study diary saved ♡'
    );
  }

  return (
    <form onSubmit={handleSaveLog} className="space-y-3.5">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#423834] mb-1">Study Hours</label>
          <input
            type="number"
            step="0.5"
            min="0"
            max="24"
            value={studyHours}
            onChange={(e) => setStudyHours(e.target.value)}
            placeholder="e.g. 7.5"
            className="diary-input w-full px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#423834] mb-1">Mood</label>
          <select
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            className="diary-input w-full px-3 py-2"
          >
            <option value="">Select mood...</option>
            <option value="focused">Focused ✨</option>
            <option value="calm">Calm & Steady</option>
            <option value="motivated">Motivated ♡</option>
            <option value="tired">Tired but trying</option>
            <option value="overwhelmed">Need catch-up</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#423834] mb-1">
          Today&apos;s Study Plan / Checklist Notes
        </label>
        <textarea
          rows={4}
          value={planSummary}
          onChange={(e) => setPlanSummary(e.target.value)}
          placeholder="Write what you plan to revise or practice today..."
          className="diary-input w-full px-3 py-2.5"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#423834] mb-1">
          Evening Reflection
        </label>
        <textarea
          rows={3}
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          placeholder="How did today go? Any takeaways?"
          className="diary-input w-full px-3 py-2.5"
        />
      </div>

      <PrimaryButton type="submit" disabled={saving} className="w-full">
        <Save className="h-4 w-4" />
        Save Day Log
      </PrimaryButton>
    </form>
  );
}

export function DayPlannerSection() {
  const {
    db,
    selectedDate,
    setSelectedDate,
    todayISO,
    subjectsById,
    dispatch,
    setActiveSection,
  } = useStudyNook();

  const calendarDay = getCalendarDayNumber(selectedDate, db.settings.calendar_start_date);
  const sunday = isSunday(selectedDate);

  const dayLectures = useMemo(
    () =>
      db.lectures
        .filter((l) => l.scheduled_date === selectedDate)
        .sort((a, b) => a.sequence_order - b.sequence_order),
    [db.lectures, selectedDate]
  );

  const dayUpdates = useMemo(
    () => db.schedule_updates.filter((u) => u.event_date === selectedDate),
    [db.schedule_updates, selectedDate]
  );

  const existingLog = db.daily_logs.find((d) => d.log_date === selectedDate);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Day-Wise Planner"
        subtitle="Inspect any date with both independent numbering systems, scheduled lectures, Sunday updates, and your study diary."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <SoftButton
              type="button"
              onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </SoftButton>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (isValidISODate(e.target.value)) setSelectedDate(e.target.value);
              }}
              className="diary-input px-3 py-2 text-sm"
            />
            <SoftButton
              type="button"
              onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
              aria-label="Next day"
            >
              Next <ChevronRight className="h-4 w-4" />
            </SoftButton>
            {selectedDate !== todayISO ? (
              <PrimaryButton type="button" onClick={() => setSelectedDate(todayISO)}>
                Today
              </PrimaryButton>
            ) : null}
          </div>
        }
      />

      {/* Dual Numbering System Header Card */}
      <DiaryCard className="bg-gradient-to-r from-[#FFFDFB] via-[#FAF5F2] to-[#F7F3FB]">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-[#5A4D48]">
              Selected Date
            </p>
            <h3 className="font-diary text-2xl font-semibold text-[#1F1917] mt-0.5">
              {formatReadableDate(selectedDate, { includeWeekday: true })}
            </h3>
            <p className="text-xs text-[#524642] mt-1">
              {sunday
                ? 'Sunday — Lecture Schedule Day pauses; Calendar Day still counts.'
                : 'Monday–Saturday — Regular Lecture Schedule Day active.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl bg-[#FFFDFB] border border-[#D8C7B9] px-4 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-[#5A4D48] font-semibold">
                System 1 • Calendar Day
              </p>
              <p className="text-xl font-bold text-[#1F1917]">
                {calendarDay ? `Day ${calendarDay}` : 'Before 16 Nov 2026'}
              </p>
            </div>
            {db.subjects.map((subj) => {
              const theme = getSubjectTheme(subj.color_key);
              const schedDay = getLectureScheduleDayNumber(selectedDate, subj.schedule_start_date);
              return (
                <div
                  key={subj.id}
                  className={`rounded-2xl border ${theme.border} ${theme.bgCard} px-3.5 py-2.5`}
                >
                  <p className={`text-[10px] uppercase tracking-wider font-semibold ${theme.textMuted}`}>
                    System 2 • {subj.short_name}
                  </p>
                  <p className={`text-xl font-bold ${theme.text}`}>
                    {sunday ? 'Sunday —' : schedDay ? `Day ${schedDay}` : 'Not Started'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </DiaryCard>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Scheduled Lectures + Special Schedule Updates */}
        <div className="lg:col-span-3 space-y-5">
          <DiaryCard>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-diary text-xl font-semibold text-[#1F1917]">
                Scheduled Lectures ({dayLectures.length})
              </h3>
              <SoftButton type="button" onClick={() => setActiveSection('lecture-tracker')}>
                Manage Lectures
              </SoftButton>
            </div>

            {dayLectures.length === 0 ? (
              <EmptyState
                icon={<Calendar className="h-5 w-5" />}
                title={sunday ? 'Sunday — No Regular Lectures' : 'No lectures scheduled on this date'}
                description={
                  sunday
                    ? 'Mon–Sat lecture numbering does not advance on Sunday.'
                    : 'Schedule or import lectures in Lecture Tracker to populate this date.'
                }
              />
            ) : (
              <div className="space-y-2.5">
                {dayLectures.map((lec) => {
                  const subj = subjectsById.get(lec.subject_id);
                  const theme = getSubjectTheme(subj?.color_key);
                  const done = lec.status === 'completed';
                  return (
                    <div
                      key={lec.id}
                      className={`rounded-2xl border p-3.5 flex items-start justify-between gap-3 ${
                        done ? 'bg-[#F6FAF6] border-[#CFE0CC]' : `${theme.bgCard} ${theme.border}`
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <AnimatedLectureCheckbox
                          checked={done}
                          ariaLabel="Toggle lecture completion"
                          onToggle={() =>
                            void dispatch(
                              {
                                type: 'set_lecture_status',
                                id: lec.id,
                                status: done ? 'pending' : 'completed',
                                completed_date: done ? null : todayISO,
                              },
                              done ? 'Marked pending.' : 'Lecture marked completed ♡'
                            )
                          }
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <SubjectIllustration colorKey={subj?.color_key} size={20} />
                            <SubjectBadge subject={subj} size="xs" />
                            {lec.lecture_number || lec.part ? (
                              <span className="text-xs font-semibold text-[#362E2B]">
                                {lec.lecture_number ? `Lec ${lec.lecture_number}` : ''}
                                {lec.part ? ` • ${lec.part}` : ''}
                              </span>
                            ) : null}
                            {lec.lecture_schedule_day ? (
                              <span className="text-[11px] text-[#524642]">
                                Sched Day {lec.lecture_schedule_day}
                              </span>
                            ) : null}
                          </div>
                          <p
                            className={`text-sm font-medium ${
                              done ? 'line-through text-[#5A4D48]' : 'text-[#1F1917]'
                            }`}
                          >
                            {lec.title || 'Untitled lecture slot'}
                          </p>
                          {(lec.chapter_name || lec.topic || lec.duration_label) ? (
                            <p className="text-xs text-[#524642] mt-1 flex flex-wrap items-center gap-2">
                              {lec.chapter_name ? <span>{lec.chapter_name}</span> : null}
                              {lec.topic ? <span>• {lec.topic}</span> : null}
                              {lec.duration_label ? (
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3" /> {lec.duration_label}
                                </span>
                              ) : null}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </DiaryCard>

          <DiaryCard>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#B84A6E]" />
                <h3 className="font-diary text-lg font-semibold text-[#1F1917]">
                  Schedule Updates / Tests ({dayUpdates.length})
                </h3>
              </div>
              <SoftButton type="button" onClick={() => setActiveSection('schedule-updates')}>
                Add Update
              </SoftButton>
            </div>
            {dayUpdates.length === 0 ? (
              <p className="text-sm text-[#524642]">
                No Sunday tests, mock exams, or extra classes on this date.
              </p>
            ) : (
              <div className="space-y-2.5">
                {dayUpdates.map((upd) => {
                  const subj = upd.subject_id ? subjectsById.get(upd.subject_id) : null;
                  return (
                    <div
                      key={upd.id}
                      className="rounded-2xl bg-[#FCE8EE] border border-[#E3A8BB] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <SubjectBadge subject={subj} size="xs" />
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6E1F39]">
                          {upd.update_type.replace('_', ' ')} • {upd.status}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#1F1917]">{upd.title}</p>
                      {(upd.start_time || upd.duration_label || upd.syllabus) ? (
                        <p className="text-xs text-[#524642] mt-1">
                          {[upd.start_time, upd.duration_label, upd.syllabus]
                            .filter(Boolean)
                            .join(' • ')}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </DiaryCard>
        </div>

        {/* Daily Study Log / Reflection Form */}
        <DiaryCard className="lg:col-span-2 h-fit">
          <h3 className="font-diary text-xl font-semibold text-[#1F1917] mb-1">
            Daily Study Log
          </h3>
          <p className="text-xs text-[#524642] mb-4">
            Personal diary entry for {formatReadableDate(selectedDate, { shortMonth: true })}.
          </p>

          <DailyLogForm
            key={`${selectedDate}-${existingLog?.updated_at ?? 'new'}`}
            selectedDate={selectedDate}
            existingLog={existingLog}
          />
        </DiaryCard>
      </div>
    </div>
  );
}
