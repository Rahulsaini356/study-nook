'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  HelpCircle,
  NotebookPen,
  Snowflake,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  addDaysISO,
  diffDaysISO,
  formatReadableDate,
  getCalendarDayNumber,
  getLectureScheduleDayNumber,
  getWeekStartMondayISO,
  isSunday,
} from '@/lib/date-utils';
import { getSubjectTheme } from '@/lib/subject-theme';
import { AnimatedLectureCheckbox } from '../AnimatedLectureCheckbox';
import {
  FloatingDiarySparkles,
  SubjectIllustration,
  WelcomeStationeryIllustration,
} from '../DiaryMotifs';
import { useStudyNook } from '../StudyNookProvider';
import { StudyStreakWidget } from '../StudyStreakWidget';
import {
  DiaryCard,
  EmptyState,
  PrimaryButton,
  ProgressBar,
  SoftButton,
  SubjectBadge,
} from '../ui';

export function DashboardSection() {
  const {
    db,
    todayISO,
    subjectsById,
    backlogs,
    setActiveSection,
    setSelectedDate,
    dispatch,
  } = useStudyNook();

  const calendarDay = getCalendarDayNumber(todayISO, db.settings.calendar_start_date);
  const sunday = isSunday(todayISO);
  const daysToExam = Math.max(0, diffDaysISO(todayISO, db.settings.exam_date));
  const currentWeekStart = getWeekStartMondayISO(todayISO);

  const todaysLectures = useMemo(
    () =>
      db.lectures
        .filter((l) => l.scheduled_date === todayISO)
        .sort((a, b) => a.sequence_order - b.sequence_order),
    [db.lectures, todayISO]
  );

  const tomorrowISO = addDaysISO(todayISO, 1);
  const tomorrowsLectures = useMemo(
    () =>
      db.lectures
        .filter((l) => l.scheduled_date === tomorrowISO)
        .sort((a, b) => a.sequence_order - b.sequence_order),
    [db.lectures, tomorrowISO]
  );

  const todaysUpdates = useMemo(
    () => db.schedule_updates.filter((u) => u.event_date === todayISO),
    [db.schedule_updates, todayISO]
  );

  const upcomingUpdates = useMemo(
    () =>
      db.schedule_updates
        .filter((u) => u.event_date >= todayISO && u.status === 'upcoming')
        .sort((a, b) => a.event_date.localeCompare(b.event_date))
        .slice(0, 4),
    [db.schedule_updates, todayISO]
  );

  const weekTasks = useMemo(
    () => db.weekly_tasks.filter((t) => t.week_start_date === currentWeekStart),
    [db.weekly_tasks, currentWeekStart]
  );
  const completedWeekTasks = weekTasks.filter((t) => t.is_completed).length;

  const totalLectures = db.lectures.length;
  const completedLectures = db.lectures.filter((l) => l.status === 'completed').length;
  const openDoubts = db.doubts.filter((d) => d.status !== 'resolved').length;

  const todaysLog = db.daily_logs.find((d) => d.log_date === todayISO);
  const [greeting, setGreeting] = useState('Welcome back');

  useEffect(() => {
    const id = window.setTimeout(() => {
      const hr = new Date().getHours();
      if (hr < 12) setGreeting('Good morning');
      else if (hr < 17) setGreeting('Good afternoon');
      else setGreeting('Good evening');
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className="space-y-6">
      {/* Hero Diary Banner */}
      <div className="diary-card relative overflow-hidden p-5 sm:p-6 bg-[#FFFDFB]">
        <FloatingDiarySparkles />
        <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <WelcomeStationeryIllustration />
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FCE8EE] border border-[#E3A8BB] px-3 py-1 text-xs font-medium text-[#6E1F39]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{db.settings.exam_name}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE8FA] border border-[#BFA9E4] px-3 py-1 text-xs font-medium text-[#3B2366]">
                  <Snowflake className="h-3.5 w-3.5" />
                  <span>Winter Study Diary</span>
                </div>
              </div>
              <h2 className="font-diary text-2xl sm:text-3xl font-semibold text-[#1F1917]">
                {greeting}, {db.settings.student_name} ♡
              </h2>
              <p className="text-sm text-[#524642] mt-1">
                {formatReadableDate(todayISO, { includeWeekday: true })}
                {sunday
                  ? ' • Sunday (Lecture Schedule Day pauses)'
                  : ' • Regular Mon–Sat Lecture Day'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3">
            <div className="rounded-2xl bg-[#FFFDFB] border border-[#D8C7B9] px-4 py-3 min-w-[130px]">
              <p className="text-[11px] uppercase tracking-wider text-[#5A4D48] font-semibold">
                Calendar Day
              </p>
              <p className="text-2xl font-bold text-[#1F1917] mt-0.5">
                {calendarDay ? `Day ${calendarDay}` : 'Pre-Start'}
              </p>
              <p className="text-[11px] text-[#5A4D48]">Since 16 Nov 2026</p>
            </div>

            <div className="rounded-2xl bg-[#FFFDFB] border border-[#D8C7B9] px-4 py-3 min-w-[140px]">
              <p className="text-[11px] uppercase tracking-wider text-[#5A4D48] font-semibold">
                Exam Countdown
              </p>
              <p className="text-2xl font-bold text-[#6E1F39] mt-0.5">
                {daysToExam} days
              </p>
              <p className="text-[11px] text-[#5A4D48]">
                Target: {formatReadableDate(db.settings.exam_date, { shortMonth: true })}
              </p>
            </div>
          </div>
        </div>

        {/* Independent Per-Subject Lecture Schedule Day Strip */}
        <div className="mt-5 pt-4 border-t border-[#EFE5DC]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A4D48] mb-2.5">
            Today&apos;s Subject Lecture Schedule Day (Mon–Sat Only)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {db.subjects.map((subj) => {
              const theme = getSubjectTheme(subj.color_key);
              const schedDay = getLectureScheduleDayNumber(todayISO, subj.schedule_start_date);
              return (
                <div
                  key={subj.id}
                  className={`rounded-2xl border ${theme.border} ${theme.bgCard} px-3.5 py-2.5 flex items-center justify-between`}
                >
                  <div>
                    <p className={`text-xs font-semibold ${theme.text}`}>{subj.name}</p>
                    <p className={`text-[11px] ${theme.textMuted}`}>
                      Start: {formatReadableDate(subj.schedule_start_date, { shortMonth: true })}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${theme.bgBadge}`}>
                    {sunday ? 'Sunday Pause' : schedDay ? `Lec Day ${schedDay}` : 'Not Started'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setActiveSection('lecture-tracker')}
          className="diary-card p-4 text-left hover:border-[#D9C7B9] transition-colors"
        >
          <div className="flex items-center justify-between text-[#524642] mb-2">
            <span className="text-xs font-medium">Lectures Completed</span>
            <BookOpen className="h-4 w-4 text-[#7C56BE]" />
          </div>
          <p className="text-2xl font-bold text-[#1F1917]">
            {completedLectures}{' '}
            <span className="text-sm font-normal text-[#5A4D48]">/ {totalLectures}</span>
          </p>
          <div className="mt-2.5">
            <ProgressBar
              value={completedLectures}
              max={totalLectures}
              colorClass="bg-[#7C56BE]"
              trackClass="bg-[#ECE4F7]"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('backlogs')}
          className="diary-card p-4 text-left hover:border-[#D9C7B9] transition-colors"
        >
          <div className="flex items-center justify-between text-[#524642] mb-2">
            <span className="text-xs font-medium">Active Backlogs</span>
            <AlertCircle className="h-4 w-4 text-[#B84A6E]" />
          </div>
          <p className="text-2xl font-bold text-[#6E1F39]">{backlogs.length}</p>
          <p className="text-[11px] text-[#5A4D48] mt-1">
            {backlogs.length === 0 ? 'All caught up ♡' : 'Tap to clear without shifting'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('weekly-tasks')}
          className="diary-card p-4 text-left hover:border-[#D9C7B9] transition-colors"
        >
          <div className="flex items-center justify-between text-[#524642] mb-2">
            <span className="text-xs font-medium">Weekly Goals</span>
            <Target className="h-4 w-4 text-[#4E8956]" />
          </div>
          <p className="text-2xl font-bold text-[#17361D]">
            {completedWeekTasks}{' '}
            <span className="text-sm font-normal text-[#5A4D48]">/ {weekTasks.length}</span>
          </p>
          <div className="mt-2.5">
            <ProgressBar
              value={completedWeekTasks}
              max={weekTasks.length}
              colorClass="bg-[#4E8956]"
              trackClass="bg-[#E4EFE2]"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('doubts')}
          className="diary-card p-4 text-left hover:border-[#D9C7B9] transition-colors"
        >
          <div className="flex items-center justify-between text-[#524642] mb-2">
            <span className="text-xs font-medium">Pending Doubts</span>
            <HelpCircle className="h-4 w-4 text-[#B84A6E]" />
          </div>
          <p className="text-2xl font-bold text-[#1F1917]">{openDoubts}</p>
          <p className="text-[11px] text-[#5A4D48] mt-1">
            {db.doubts.length} total tracked
          </p>
        </button>
      </div>

      {/* Main Grid: Today's Schedule + Upcoming Updates & Subject Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <DiaryCard>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-diary text-xl font-semibold text-[#1F1917]">
                  Today&apos;s Scheduled Lectures
                </h3>
                <p className="text-xs text-[#524642]">
                  {sunday
                    ? 'Sunday has no regular Mon–Sat lectures. Great day for tests, backlogs & revision.'
                    : `${todaysLectures.length} lecture(s) scheduled for ${formatReadableDate(todayISO, { shortMonth: true })}`}
                </p>
              </div>
              <SoftButton
                type="button"
                onClick={() => {
                  setSelectedDate(todayISO);
                  setActiveSection('day-planner');
                }}
              >
                Open Day Plan <ArrowRight className="h-4 w-4" />
              </SoftButton>
            </div>

            {todaysLectures.length === 0 ? (
              <div className="space-y-4">
                <EmptyState
                  icon={<Calendar className="h-5 w-5" />}
                  title={sunday ? 'Sunday Rest & Revision Day ❄️' : 'No lectures scheduled for today'}
                  description={
                    sunday
                      ? 'Regular lectures only run Monday–Saturday. Check Schedule Updates below for Sunday tests or clear a backlog.'
                      : 'Add or import your Accounts, Law, or Direct Tax lectures in Lecture Tracker to see your daily schedule here.'
                  }
                  action={
                    <PrimaryButton
                      type="button"
                      onClick={() =>
                        setActiveSection(sunday && backlogs.length > 0 ? 'backlogs' : 'lecture-tracker')
                      }
                    >
                      {sunday && backlogs.length > 0 ? 'Clear Backlogs' : 'Go to Lecture Tracker'}
                    </PrimaryButton>
                  }
                />

                {tomorrowsLectures.length > 0 ? (
                  <div className="rounded-2xl bg-[#F5EDE4]/70 border border-[#D8C7B9] p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5A4D48]">
                        Tomorrow&apos;s Preview ({formatReadableDate(tomorrowISO, { shortMonth: true })})
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDate(tomorrowISO);
                          setActiveSection('day-planner');
                        }}
                        className="text-xs font-semibold text-[#6E1F39] hover:underline"
                      >
                        View in Day Plan →
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {tomorrowsLectures.map((lec) => {
                        const subj = subjectsById.get(lec.subject_id);
                        return (
                          <div
                            key={lec.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/90 border border-[#E2D4C8] px-3 py-2 text-xs"
                          >
                            <span className="flex items-center gap-2 font-medium text-[#1F1917]">
                              <SubjectBadge subject={subj} size="xs" />
                              {lec.title || `Lecture ${lec.lecture_number}`}
                            </span>
                            {lec.duration_label ? (
                              <span className="text-[#524642]">{lec.duration_label}</span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="space-y-2.5">
                {todaysLectures.map((lec) => {
                  const subj = subjectsById.get(lec.subject_id);
                  const theme = getSubjectTheme(subj?.color_key);
                  const done = lec.status === 'completed';
                  return (
                    <motion.div
                      key={lec.id}
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.15 }}
                      className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                        done ? 'bg-[#F7FAF7] border-[#D5E5D2]' : `${theme.bgCard} ${theme.border}`
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <AnimatedLectureCheckbox
                          checked={done}
                          ariaLabel={done ? 'Mark pending' : 'Mark completed'}
                          onToggle={() =>
                            void dispatch(
                              {
                                type: 'set_lecture_status',
                                id: lec.id,
                                status: done ? 'pending' : 'completed',
                                completed_date: done ? null : todayISO,
                              },
                              done ? 'Marked lecture pending.' : 'Lecture completed ♡'
                            )
                          }
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <SubjectBadge subject={subj} size="xs" />
                            {lec.lecture_number || lec.part ? (
                              <span className="text-[11px] font-semibold text-[#362E2B]">
                                {lec.lecture_number ? `Lec ${lec.lecture_number}` : ''}
                                {lec.part ? ` (${lec.part})` : ''}
                              </span>
                            ) : null}
                            {lec.lecture_schedule_day ? (
                              <span className="text-[11px] text-[#5A4D48]">
                                • Sched Day {lec.lecture_schedule_day}
                              </span>
                            ) : null}
                          </div>
                          <p
                            className={`text-sm font-medium ${
                              done ? 'line-through text-[#5A4D48]' : 'text-[#1F1917]'
                            }`}
                          >
                            {lec.title || 'Untitled lecture slot (edit in Lecture Tracker)'}
                          </p>
                          {(lec.chapter_name || lec.duration_label) ? (
                            <p className="text-xs text-[#524642] mt-0.5 flex flex-wrap items-center gap-2">
                              {lec.chapter_name ? <span>{lec.chapter_name}</span> : null}
                              {lec.duration_label ? (
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3" /> {lec.duration_label}
                                </span>
                              ) : null}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {todaysUpdates.length > 0 ? (
              <div className="mt-4 pt-4 border-t border-[#E2D4C8]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5A4D48] mb-2">
                  Special Schedule Updates Today
                </p>
                <div className="space-y-2">
                  {todaysUpdates.map((upd) => (
                    <div
                      key={upd.id}
                      className="rounded-xl bg-[#FCE8EE] border border-[#E3A8BB] px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#5A172D]">{upd.title}</p>
                        <p className="text-xs text-[#A26074]">
                          {upd.start_time || 'Time flexible'}
                          {upd.syllabus ? ` • ${upd.syllabus}` : ''}
                        </p>
                      </div>
                      <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-[#6E1F39] capitalize">
                        {upd.update_type.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </DiaryCard>

          {/* Subject Overview */}
          <DiaryCard>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-diary text-xl font-semibold text-[#1F1917]">
                Subject Progress Snapshot
              </h3>
              <SoftButton type="button" onClick={() => setActiveSection('subjects')}>
                Subjects & Chapters
              </SoftButton>
            </div>
            <div className="space-y-4">
              {db.subjects.map((subj) => {
                const theme = getSubjectTheme(subj.color_key);
                const list = db.lectures.filter((l) => l.subject_id === subj.id);
                const done = list.filter((l) => l.status === 'completed').length;
                const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
                return (
                  <div key={subj.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className={`inline-flex items-center gap-2 font-semibold ${theme.text}`}>
                        <SubjectIllustration colorKey={subj.color_key} size={24} />
                        {subj.name}
                      </span>
                      <span className="text-xs text-[#524642]">
                        {done} / {list.length} lectures ({pct}%)
                      </span>
                    </div>
                    <ProgressBar
                      value={done}
                      max={list.length}
                      colorClass={theme.progressBar}
                      trackClass={theme.progressTrack}
                    />
                  </div>
                );
              })}
            </div>
          </DiaryCard>
        </div>

        {/* Right Column: Study Streak + Diary Reflection + Upcoming Tests/Updates */}
        <div className="space-y-5">
          <StudyStreakWidget />

          <DiaryCard>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-diary text-lg font-semibold text-[#1F1917]">
                Today&apos;s Study Diary
              </h3>
              <NotebookPen className="h-4 w-4 text-[#B84A6E]" />
            </div>
            {todaysLog?.plan_summary || todaysLog?.reflection ? (
              <div className="space-y-2 text-sm text-[#362E2B]">
                {todaysLog.plan_summary ? (
                  <p className="rounded-xl bg-[#F5EDE4] p-3 border border-[#D8C7B9]">
                    {todaysLog.plan_summary}
                  </p>
                ) : null}
                {todaysLog.reflection ? (
                  <p className="text-xs text-[#524642] italic">“{todaysLog.reflection}”</p>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-[#524642]">
                No study reflection logged for today yet. Jot down your plan or hours studied.
              </p>
            )}
            <SoftButton
              type="button"
              onClick={() => {
                setSelectedDate(todayISO);
                setActiveSection('day-planner');
              }}
              className="w-full mt-3"
            >
              Write Today&apos;s Diary Entry
            </SoftButton>
          </DiaryCard>

          <DiaryCard>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-diary text-lg font-semibold text-[#1F1917]">
                Upcoming Tests & Updates
              </h3>
              <button
                type="button"
                onClick={() => setActiveSection('schedule-updates')}
                className="text-xs font-medium text-[#6E1F39] hover:underline"
              >
                View all
              </button>
            </div>
            {upcomingUpdates.length === 0 ? (
              <p className="text-sm text-[#524642]">
                No upcoming Sunday tests or extra sessions added yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingUpdates.map((upd) => {
                  const subj = upd.subject_id ? subjectsById.get(upd.subject_id) : null;
                  return (
                    <div
                      key={upd.id}
                      className="rounded-xl bg-[#F5EDE4] border border-[#D8C7B9] p-3"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <SubjectBadge subject={subj} size="xs" />
                        <span className="text-[11px] font-medium text-[#524642]">
                          {formatReadableDate(upd.event_date, { shortMonth: true })}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#1F1917]">{upd.title}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </DiaryCard>
        </div>
      </div>
    </div>
  );
}
