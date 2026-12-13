'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  addDaysISO,
  getWeekdayName,
  getWeekStartMondayISO,
} from '@/lib/date-utils';
import { BlossomGlyph } from './DiaryMotifs';
import { useStudyNook } from './StudyNookProvider';
import { DiaryCard } from './ui';

export function StudyStreakWidget() {
  const { db, todayISO } = useStudyNook();

  const { streakDays, weekDays, totalActiveThisWeek } = useMemo(() => {
    const activeDates = new Set<string>();
    for (const lec of db.lectures) {
      if (lec.status === 'completed' && lec.completed_date) {
        activeDates.add(lec.completed_date);
      }
    }
    for (const log of db.daily_logs) {
      if (
        (log.study_hours && log.study_hours > 0) ||
        log.plan_summary.trim() ||
        log.reflection.trim()
      ) {
        activeDates.add(log.log_date);
      }
    }

    // Count consecutive active days ending today (or yesterday if today hasn't been logged yet)
    let streak = 0;
    let cursor = activeDates.has(todayISO) ? todayISO : addDaysISO(todayISO, -1);
    while (activeDates.has(cursor)) {
      streak += 1;
      cursor = addDaysISO(cursor, -1);
    }

    const weekStart = getWeekStartMondayISO(todayISO);
    const days = Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysISO(weekStart, i);
      return {
        iso,
        shortDay: getWeekdayName(iso, true),
        active: activeDates.has(iso),
        isToday: iso === todayISO,
      };
    });

    return {
      streakDays: streak,
      weekDays: days,
      totalActiveThisWeek: days.filter((d) => d.active).length,
    };
  }, [db.lectures, db.daily_logs, todayISO]);

  return (
    <DiaryCard className="bg-gradient-to-br from-[#FFFFFF] via-[#FFF9FA] to-[#F6F1FC]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-[#5A4D48]">
            Study Rhythm ✿
          </p>
          <h3 className="font-diary text-lg font-semibold text-[#1F1917]">
            {streakDays === 0
              ? 'Plant Today’s Blossom'
              : `${streakDays}-Day Study Streak`}
          </h3>
        </div>
        <span className="rounded-full bg-[#FCE8EE] border border-[#E3A8BB] px-2.5 py-1 text-xs font-bold text-[#6E1F39]">
          {totalActiveThisWeek}/7 this week
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {weekDays.map((d) => (
          <motion.div
            key={d.iso}
            whileHover={{ y: -2 }}
            className={`rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-1 border transition-colors ${
              d.isToday
                ? 'bg-[#FCE8EE]/70 border-[#B84A6E]'
                : d.active
                  ? 'bg-[#ECF5EC]/70 border-[#9EC29B]'
                  : 'bg-[#F5EDE4]/60 border-[#E2D4C8]'
            }`}
          >
            <span
              className={`text-[10px] font-semibold ${
                d.isToday ? 'text-[#6E1F39]' : 'text-[#524642]'
              }`}
            >
              {d.shortDay}
            </span>
            <BlossomGlyph active={d.active} />
          </motion.div>
        ))}
      </div>

      <p className="text-[11px] text-[#524642] mt-2.5 leading-relaxed">
        {streakDays > 0
          ? 'Keep blooming—every completed lecture or diary entry lights up a flower ♡'
          : 'Complete any lecture or save a daily diary log to bloom today’s flower.'}
      </p>
    </DiaryCard>
  );
}
