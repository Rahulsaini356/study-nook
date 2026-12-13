'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import {
  formatReadableDate,
  getCalendarDayNumber,
  getLectureScheduleDayNumber,
  getMonthGridDates,
  isLectureBacklog,
  isSunday,
} from '@/lib/date-utils';
import { getSubjectTheme } from '@/lib/subject-theme';
import { AnimatedLectureCheckbox } from '../AnimatedLectureCheckbox';
import { useStudyNook } from '../StudyNookProvider';
import {
  DiaryCard,
  PrimaryButton,
  SectionHeader,
  SoftButton,
  SubjectBadge,
} from '../ui';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarSection() {
  const {
    db,
    todayISO,
    selectedDate,
    setSelectedDate,
    setActiveSection,
    subjectsById,
    dispatch,
  } = useStudyNook();

  const initialParts = selectedDate.split('-').map(Number);
  const [viewYear, setViewYear] = useState(initialParts[0] || 2026);
  const [viewMonth0, setViewMonth0] = useState((initialParts[1] || 12) - 1);

  const gridDates = useMemo(
    () => getMonthGridDates(viewYear, viewMonth0),
    [viewYear, viewMonth0]
  );

  const monthTitle = useMemo(() => {
    const dt = new Date(Date.UTC(viewYear, viewMonth0, 1));
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'UTC',
      month: 'long',
      year: 'numeric',
    }).format(dt);
  }, [viewYear, viewMonth0]);

  const { lectures, schedule_updates: scheduleUpdates } = db;

  const lecturesByDate = useMemo(() => {
    const map = new Map<string, typeof lectures>();
    for (const lec of lectures) {
      if (!lec.scheduled_date) continue;
      const arr = map.get(lec.scheduled_date) ?? [];
      arr.push(lec);
      map.set(lec.scheduled_date, arr);
    }
    return map;
  }, [lectures]);

  const updatesByDate = useMemo(() => {
    const map = new Map<string, typeof scheduleUpdates>();
    for (const upd of scheduleUpdates) {
      const arr = map.get(upd.event_date) ?? [];
      arr.push(upd);
      map.set(upd.event_date, arr);
    }
    return map;
  }, [scheduleUpdates]);

  function stepMonth(delta: number) {
    const dt = new Date(Date.UTC(viewYear, viewMonth0 + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth0(dt.getUTCMonth());
  }

  function jumpToISO(iso: string) {
    const [y, m] = iso.split('-').map(Number);
    setViewYear(y);
    setViewMonth0(m - 1);
    setSelectedDate(iso);
  }

  const selectedLectures = lecturesByDate.get(selectedDate) ?? [];
  const selectedUpdates = updatesByDate.get(selectedDate) ?? [];
  const selectedCalDay = getCalendarDayNumber(
    selectedDate,
    db.settings.calendar_start_date
  );
  const selectedIsSunday = isSunday(selectedDate);

  const currentMonthPrefix = `${viewYear}-${String(viewMonth0 + 1).padStart(2, '0')}`;

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Calendar"
        subtitle="Click any date to inspect its Calendar Day, Mon–Sat subject schedule days, lectures, and Sunday updates."
        action={
          <div className="flex flex-wrap gap-2">
            <SoftButton type="button" onClick={() => jumpToISO(db.settings.calendar_start_date)}>
              Day 1 (Nov 2026)
            </SoftButton>
            <SoftButton type="button" onClick={() => jumpToISO(todayISO)}>
              Today
            </SoftButton>
            <SoftButton type="button" onClick={() => jumpToISO(db.settings.exam_date)}>
              Exam (Sep 2027)
            </SoftButton>
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Monthly Grid */}
        <DiaryCard className="xl:col-span-2 p-3.5 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-diary text-xl sm:text-2xl font-semibold text-[#1F1917]">
              {monthTitle}
            </h3>
            <div className="flex items-center gap-1.5">
              <SoftButton
                type="button"
                onClick={() => stepMonth(-1)}
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </SoftButton>
              <SoftButton
                type="button"
                onClick={() => stepMonth(1)}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </SoftButton>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mb-1.5">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className={`text-center text-[11px] font-semibold py-1 ${
                  wd === 'Sun' ? 'text-[#A26074]' : 'text-[#5A4D48]'
                }`}
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {gridDates.map((iso) => {
              const inMonth = iso.startsWith(currentMonthPrefix);
              const dayNum = Number(iso.slice(8, 10));
              const calDay = getCalendarDayNumber(iso, db.settings.calendar_start_date);
              const sunday = isSunday(iso);
              const isToday = iso === todayISO;
              const isSelected = iso === selectedDate;
              const lecs = lecturesByDate.get(iso) ?? [];
              const upds = updatesByDate.get(iso) ?? [];
              const hasBacklog = lecs.some((l) => isLectureBacklog(l, todayISO));

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`relative min-h-[64px] sm:min-h-[82px] rounded-xl sm:rounded-2xl p-1.5 sm:p-2 text-left border transition-colors flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#FCE8EE] border-[#C95479]'
                      : isToday
                        ? 'bg-[#F3EDFC] border-[#9E82CC]'
                        : sunday
                          ? 'bg-[#FAF3F5]/80 border-[#EAD8DD] hover:border-[#DFC6CE]'
                          : 'bg-[#FFFDFB] border-[#D8C7B9] hover:border-[#B8A496]'
                  } ${!inMonth ? 'opacity-45' : ''}`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="calendar-selected-outline"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl ring-2 ring-[#B84A6E]/55"
                    />
                  ) : null}
                  <div className="relative z-10 flex items-start justify-between gap-1 w-full">
                    <span
                      className={`text-xs sm:text-sm font-semibold ${
                        isToday ? 'text-[#3B2366]' : 'text-[#1F1917]'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {calDay ? (
                      <span className="text-[9px] sm:text-[10px] font-semibold text-[#5A4D48] bg-[#F2E7DC] rounded-md px-1">
                        D{calDay}
                      </span>
                    ) : null}
                  </div>

                  <div className="relative z-10 flex flex-wrap items-center gap-1 mt-1">
                    {db.subjects.map((subj) => {
                      const count = lecs.filter((l) => l.subject_id === subj.id).length;
                      if (count === 0) return null;
                      const theme = getSubjectTheme(subj.color_key);
                      return (
                        <span
                          key={subj.id}
                          title={`${subj.name}: ${count}`}
                          className={`inline-flex items-center gap-0.5 rounded-full px-1 sm:px-1.5 py-0.5 text-[9px] font-bold ${theme.bgBadge}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
                          <span className="hidden sm:inline">{count}</span>
                        </span>
                      );
                    })}
                    {upds.length > 0 ? (
                      <span
                        title={`${upds.length} test/update`}
                        className="inline-flex items-center rounded-full bg-[#FCE8EE] border border-[#E3A8BB] px-1 py-0.5 text-[9px] font-bold text-[#6E1F39]"
                      >
                        ✦
                      </span>
                    ) : null}
                    {hasBacklog ? (
                      <span className="h-2 w-2 rounded-full bg-[#B84A6E]" title="Backlog" />
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-[#E2D4C8] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#524642]">
            {db.subjects.map((subj) => {
              const theme = getSubjectTheme(subj.color_key);
              return (
                <span key={subj.id} className="inline-flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${theme.dot}`} />
                  {subj.name}
                </span>
              );
            })}
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-[#B84A6E]" /> Test / Update
            </span>
          </div>
        </DiaryCard>

        {/* Clicked Date Detail Panel */}
        <DiaryCard className="h-fit space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedDate}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              <div className="pb-3 border-b border-[#E2D4C8]">
                <p className="text-[11px] uppercase tracking-wider font-semibold text-[#5A4D48]">
                  Selected Date Details
                </p>
                <h3 className="font-diary text-xl font-semibold text-[#1F1917] mt-0.5">
                  {formatReadableDate(selectedDate, { includeWeekday: true })}
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#F2E7DC] border border-[#CDB9A8] px-2.5 py-0.5 text-xs font-semibold text-[#2D2522]">
                    Calendar Day: {selectedCalDay ? `Day ${selectedCalDay}` : 'Pre-start'}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      selectedIsSunday
                        ? 'bg-[#F7CEDB] text-[#6E1F39]'
                        : 'bg-[#CCE3CA] text-[#17361D]'
                    }`}
                  >
                    {selectedIsSunday ? 'Sunday (No Lec Increment)' : 'Mon–Sat Lecture Day'}
                  </span>
                </div>
              </div>

              {/* Per-subject schedule day */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A4D48]">
                  Subject Lecture Days
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {db.subjects.map((subj) => {
                    const theme = getSubjectTheme(subj.color_key);
                    const d = getLectureScheduleDayNumber(
                      selectedDate,
                      subj.schedule_start_date
                    );
                    return (
                      <div
                        key={subj.id}
                        className={`rounded-xl border ${theme.border} ${theme.bgCard} p-2 text-center`}
                      >
                        <p className={`text-[10px] font-semibold truncate ${theme.textMuted}`}>
                          {subj.short_name}
                        </p>
                        <p className={`text-xs font-bold ${theme.text}`}>
                          {selectedIsSunday ? '—' : d ? `D${d}` : '—'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Lectures on date */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A4D48] mb-2">
                  Lectures ({selectedLectures.length})
                </p>
                {selectedLectures.length === 0 ? (
                  <p className="text-xs text-[#524642]">No lectures scheduled for this date.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedLectures.map((lec) => {
                      const subj = subjectsById.get(lec.subject_id);
                      const done = lec.status === 'completed';
                      return (
                        <div
                          key={lec.id}
                          className="rounded-xl bg-[#F5EDE4] border border-[#D8C7B9] p-2.5 flex items-start gap-2.5"
                        >
                          <AnimatedLectureCheckbox
                            checked={done}
                            ariaLabel="Toggle lecture completion"
                            onToggle={() =>
                              void dispatch({
                                type: 'set_lecture_status',
                                id: lec.id,
                                status: done ? 'pending' : 'completed',
                                completed_date: done ? null : todayISO,
                              })
                            }
                          />
                          <div className="min-w-0">
                            <SubjectBadge subject={subj} size="xs" />
                            <p
                              className={`text-xs font-medium mt-1 ${
                                done ? 'line-through text-[#5A4D48]' : 'text-[#1F1917]'
                              }`}
                            >
                              {lec.lecture_number ? `Lec ${lec.lecture_number}: ` : ''}
                              {lec.title || 'Untitled slot'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {selectedUpdates.length > 0 ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A4D48] mb-2">
                    Tests & Schedule Updates ({selectedUpdates.length})
                  </p>
                  <div className="space-y-1.5">
                    {selectedUpdates.map((upd) => (
                      <div
                        key={upd.id}
                        className="rounded-xl bg-[#FCE8EE] border border-[#E3A8BB] p-2.5 text-xs text-[#5A172D]"
                      >
                        <p className="font-semibold">{upd.title}</p>
                        {upd.start_time ? <p>{upd.start_time}</p> : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </motion.div>
          </AnimatePresence>

          <PrimaryButton
            type="button"
            onClick={() => setActiveSection('day-planner')}
            className="w-full"
          >
            Open in Day-Wise Planner <ArrowRight className="h-4 w-4" />
          </PrimaryButton>
        </DiaryCard>
      </div>
    </div>
  );
}
