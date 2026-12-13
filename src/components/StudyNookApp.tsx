'use client';

import React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { AppShell } from './AppShell';
import { AuthGate } from './AuthGate';
import { StudyNookProvider, useStudyNook } from './StudyNookProvider';
import { BacklogsSection } from './sections/BacklogsSection';
import { CalendarSection } from './sections/CalendarSection';
import { DashboardSection } from './sections/DashboardSection';
import { DayPlannerSection } from './sections/DayPlannerSection';
import { DoubtsSection } from './sections/DoubtsSection';
import { LectureTrackerSection } from './sections/LectureTrackerSection';
import { NotesSection } from './sections/NotesSection';
import { ProgressSection } from './sections/ProgressSection';
import { ScheduleUpdatesSection } from './sections/ScheduleUpdatesSection';
import { SettingsSection } from './sections/SettingsSection';
import { SubjectsSection } from './sections/SubjectsSection';
import { WeeklyTasksSection } from './sections/WeeklyTasksSection';

function BrandedLoadingScreen() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-gradient-to-br from-[#F5EDE4] via-[#F7EFEA] to-[#EFE8F6] px-6 text-center">
      <div className="relative flex items-center justify-center mb-4">
        <motion.div
          animate={{ scale: [1, 1.1, 1], rotate: [0, 3, -3, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="h-16 w-16 rounded-3xl bg-[#FCE8EE] border-2 border-[#E3A8BB] flex items-center justify-center text-[#B84A6E] shadow-md"
        >
          <Heart className="h-7 w-7 fill-[#F7CEDB]" />
        </motion.div>

        <motion.span
          aria-hidden="true"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-2 -right-3 text-sm text-[#7C56BE]"
        >
          ✦
        </motion.span>
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, 3, 0] }}
          transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          className="absolute -bottom-1 -left-3 text-xs text-[#4E8956]"
        >
          ✿
        </motion.span>
      </div>

      <h1 className="font-diary text-2xl font-bold text-[#1F1917]">Study Nook ♡</h1>
      <p className="text-xs font-medium text-[#524642] mt-1">
        Opening your personal CA Intermediate diary...
      </p>

      <div className="w-44 h-1.5 rounded-full bg-[#E2D4C8] overflow-hidden mt-4">
        <motion.div
          className="h-full w-20 rounded-full bg-gradient-to-r from-[#B84A6E] via-[#7C56BE] to-[#4E8956]"
          animate={{ x: [-80, 180] }}
          transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    </div>
  );
}

function StudyNookRouter() {
  const { activeSection, loading, meta } = useStudyNook();

  if (loading) {
    return <BrandedLoadingScreen />;
  }

  if (!meta.userId) {
    return <AuthGate />;
  }

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {activeSection === 'dashboard' && <DashboardSection />}
          {activeSection === 'day-planner' && <DayPlannerSection />}
          {activeSection === 'lecture-tracker' && <LectureTrackerSection />}
          {activeSection === 'backlogs' && <BacklogsSection />}
          {activeSection === 'weekly-tasks' && <WeeklyTasksSection />}
          {activeSection === 'schedule-updates' && <ScheduleUpdatesSection />}
          {activeSection === 'calendar' && <CalendarSection />}
          {activeSection === 'subjects' && <SubjectsSection />}
          {activeSection === 'notes' && <NotesSection />}
          {activeSection === 'doubts' && <DoubtsSection />}
          {activeSection === 'progress' && <ProgressSection />}
          {activeSection === 'settings' && <SettingsSection />}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
}

export function StudyNookApp() {
  return (
    <MotionConfig reducedMotion="user">
      <StudyNookProvider>
        <StudyNookRouter />
      </StudyNookProvider>
    </MotionConfig>
  );
}
