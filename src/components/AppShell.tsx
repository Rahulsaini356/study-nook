'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  CheckSquare,
  Cloud,
  FileText,
  Heart,
  HelpCircle,
  Home,
  Layers,
  ListChecks,
  LogOut,
  Menu,
  NotebookPen,
  Settings,
  Snowflake,
  Sparkles,
  X,
} from 'lucide-react';
import { getCalendarDayNumber, isSunday } from '@/lib/date-utils';
import type { NavSectionId } from '@/types/study-nook';
import {
  NotificationBellButton,
  NotificationModal,
  useNotificationScheduler,
} from './NotificationCenter';
import { useStudyNook } from './StudyNookProvider';
import { WinterSnowfall } from './WinterSnowfall';

export interface NavItem {
  id: NavSectionId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'Daily' | 'Planning' | 'Study Desk' | 'Insights';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Home / Dashboard', shortLabel: 'Home', icon: Home, group: 'Daily' },
  {
    id: 'day-planner',
    label: 'Day-Wise Planner',
    shortLabel: 'Day Plan',
    icon: CalendarRange,
    group: 'Daily',
  },
  {
    id: 'lecture-tracker',
    label: 'Lecture Tracker',
    shortLabel: 'Lectures',
    icon: ListChecks,
    group: 'Daily',
  },
  {
    id: 'backlogs',
    label: 'Backlogs',
    shortLabel: 'Backlogs',
    icon: AlertCircle,
    group: 'Daily',
  },
  {
    id: 'weekly-tasks',
    label: 'Weekly Tasks',
    shortLabel: 'Weekly',
    icon: CheckSquare,
    group: 'Planning',
  },
  {
    id: 'schedule-updates',
    label: 'Schedule Updates',
    shortLabel: 'Updates',
    icon: Sparkles,
    group: 'Planning',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    shortLabel: 'Calendar',
    icon: CalendarDays,
    group: 'Planning',
  },
  {
    id: 'subjects',
    label: 'Subjects & Chapters',
    shortLabel: 'Subjects',
    icon: Layers,
    group: 'Study Desk',
  },
  { id: 'notes', label: 'My Notes', shortLabel: 'Notes', icon: NotebookPen, group: 'Study Desk' },
  {
    id: 'doubts',
    label: 'Doubts & Questions',
    shortLabel: 'Doubts',
    icon: HelpCircle,
    group: 'Study Desk',
  },
  {
    id: 'progress',
    label: 'Progress Report',
    shortLabel: 'Progress',
    icon: BarChart3,
    group: 'Insights',
  },
  {
    id: 'settings',
    label: 'Settings',
    shortLabel: 'Settings',
    icon: Settings,
    group: 'Insights',
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    db,
    meta,
    activeSection,
    setActiveSection,
    todayISO,
    backlogs,
    saving,
    dispatch,
    logout,
    toasts,
    dismissToast,
  } = useStudyNook();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const winterSnow = db.settings.notifications?.winter_snow_enabled ?? true;
  const { notifications, unreadNotifications } = useNotificationScheduler();

  function handleToggleSnow() {
    void dispatch({
      type: 'update_settings',
      payload: { notifications: { winter_snow_enabled: !winterSnow } },
    });
  }

  const calendarDay = getCalendarDayNumber(todayISO, db.settings.calendar_start_date);
  const openDoubtsCount = db.doubts.filter((d) => d.status !== 'resolved').length;
  const activeNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];
  const groups: NavItem['group'][] = ['Daily', 'Planning', 'Study Desk', 'Insights'];

  const handleSelectNav = (id: NavSectionId) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-gradient-to-br from-[#F5EDE4] via-[#F7EFEA] to-[#EFE8F6] relative">
      <WinterSnowfall enabled={winterSnow} />
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 z-30 border-r border-[#D8C7B9] bg-[#FFFDFB]/92 backdrop-blur-md">
        <div className="p-5 border-b border-[#E2D4C8]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-2xl bg-[#FCE8EE] border border-[#E3A8BB] flex items-center justify-center text-[#B84A6E] shadow-xs shrink-0">
                <Heart className="h-5 w-5 fill-[#F7CEDB]" />
              </div>
              <div className="min-w-0">
                <h1 className="font-diary text-xl font-bold text-[#1F1917] leading-tight truncate">
                  Study Nook ♡
                </h1>
                <p className="text-xs font-medium text-[#5A4D48]">CA Inter • Sep 2027</p>
              </div>
            </div>
            <NotificationBellButton
              unreadCount={unreadNotifications.length}
              onClick={() => setNotifOpen(true)}
            />
          </div>

          <div className="mt-4 rounded-2xl bg-[#F2E7DC] border border-[#EDE2D8] px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#5A4D48] font-semibold">
                Calendar Day
              </p>
              <p className="text-sm font-semibold text-[#1F1917]">
                {calendarDay ? `Day ${calendarDay}` : 'Pre-Start'}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                isSunday(todayISO)
                  ? 'bg-[#F7CEDB] text-[#6E1F39]'
                  : 'bg-[#CCE3CA] text-[#1D4224]'
              }`}
            >
              {isSunday(todayISO) ? 'Sunday' : 'Mon–Sat'}
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
          {groups.map((group) => (
            <div key={group}>
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#685A54]">
                {group}
              </p>
              <div className="space-y-1">
                {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  const badge =
                    item.id === 'backlogs' && backlogs.length > 0
                      ? backlogs.length
                      : item.id === 'doubts' && openDoubtsCount > 0
                        ? openDoubtsCount
                        : null;

                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileHover={{ x: 2 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => handleSelectNav(item.id)}
                      className={`relative w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'text-[#5A172D]'
                          : 'text-[#362E2B] hover:bg-[#EFE3D7]/70 hover:text-[#1F1917]'
                      }`}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="sidebar-active-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-xl bg-[#FCE8EE] border border-[#E3A8BB] shadow-xs"
                        />
                      ) : null}
                      <span className="relative z-10 flex items-center gap-2.5 truncate">
                        <span
                          className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            isActive
                              ? 'bg-white text-[#B84A6E] shadow-2xs'
                              : 'bg-[#F5EDE4] text-[#5A4D48]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badge !== null ? (
                        <span
                          className={`relative z-10 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            item.id === 'backlogs'
                              ? 'bg-[#F7CEDB] text-[#6E1F39]'
                              : 'bg-[#DFD0F8] text-[#3B2366]'
                          }`}
                        >
                          {badge}
                        </span>
                      ) : null}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-[#E2D4C8] space-y-2">
          <button
            type="button"
            onClick={handleToggleSnow}
            className="w-full rounded-xl bg-[#EFE8FA] hover:bg-[#E4DAF7] border border-[#BFA9E4] px-3 py-2 flex items-center justify-between text-xs font-semibold text-[#2F1B54] transition-colors"
          >
            <span className="flex items-center gap-2">
              <Snowflake className="h-3.5 w-3.5 text-[#7C56BE]" />
              Winter Snow Effect
            </span>
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px]">
              {winterSnow ? 'On ❄️' : 'Off'}
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectNav('settings')}
              className="flex-1 min-w-0 rounded-xl bg-[#F2E7DC] hover:bg-[#E8D8C8] border border-[#D8C7B9] px-3 py-2 text-left transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#2D2522]">
                  <Cloud className="h-3.5 w-3.5 text-[#4E8956]" />
                  {meta.mode === 'local-trial' ? 'Local Trial Mode' : 'Supabase Sync'}
                </span>
                <span className="text-[10px] text-[#5A4D48]">
                  {saving ? 'Saving...' : 'Saved'}
                </span>
              </div>
              <p className="text-[11px] text-[#5A4D48] mt-0.5 truncate">
                {meta.userEmail || 'Authorised Owner'}
              </p>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              title="Sign out securely"
              aria-label="Sign out"
              className="min-h-[46px] min-w-[42px] rounded-xl bg-[#FCE8EE] hover:bg-[#F7CEDB] border border-[#E3A8BB] flex items-center justify-center text-[#6E1F39] transition-colors shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="no-print lg:hidden sticky top-0 z-30 bg-[#FFFDFB]/95 backdrop-blur-md border-b border-[#D8C7B9] px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-[#FCE8EE] border border-[#E3A8BB] flex items-center justify-center text-[#B84A6E] shrink-0">
            <Heart className="h-4 w-4 fill-[#F7CEDB]" />
          </div>
          <div className="min-w-0">
            <p className="font-diary text-lg font-bold text-[#1F1917] leading-tight truncate">
              Study Nook ♡
            </p>
            <p className="text-xs font-medium text-[#524642] truncate">{activeNav.label}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleSnow}
            aria-label="Toggle winter snowfall"
            className={`min-h-[42px] min-w-[42px] rounded-xl border flex items-center justify-center transition-colors ${
              winterSnow
                ? 'bg-[#EFE8FA] border-[#BFA9E4] text-[#3B2366]'
                : 'bg-[#EFE3D7] border-[#CDB9A8] text-[#524642]'
            }`}
          >
            <Snowflake className="h-4 w-4" />
          </button>
          <NotificationBellButton
            unreadCount={unreadNotifications.length}
            onClick={() => setNotifOpen(true)}
          />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open all 12 sections menu"
            className="min-h-[42px] min-w-[42px] rounded-xl bg-[#EFE3D7] border border-[#CDB9A8] flex items-center justify-center text-[#2D2522]"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-72 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (iPhone-friendly 44px+ targets + safe area) */}
      <nav
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDFB]/95 backdrop-blur-md border-t border-[#D8C7B9] px-2 pt-1.5 safe-pb"
        aria-label="Quick mobile navigation"
      >
        <div className="grid grid-cols-5 gap-1">
          {(['dashboard', 'day-planner', 'lecture-tracker', 'backlogs'] as NavSectionId[]).map(
            (id) => {
              const item = NAV_ITEMS.find((n) => n.id === id)!;
              const Icon = item.icon;
              const isActive = activeSection === id;
              const badge = id === 'backlogs' && backlogs.length > 0 ? backlogs.length : null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectNav(id)}
                  className={`relative min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium transition-colors ${
                    isActive ? 'bg-[#FCE8EE] text-[#6E1F39]' : 'text-[#423834]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="truncate max-w-full">{item.shortLabel}</span>
                  {badge !== null ? (
                    <span className="absolute top-1 right-2 h-4 min-w-[16px] px-1 rounded-full bg-[#B84A6E] text-white text-[9px] font-bold flex items-center justify-center">
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            }
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium transition-colors ${
              !['dashboard', 'day-planner', 'lecture-tracker', 'backlogs'].includes(activeSection)
                ? 'bg-[#FCE8EE] text-[#6E1F39]'
                : 'text-[#423834]'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>All (12)</span>
          </button>
        </div>
      </nav>

      {/* Mobile Full 12-Section Drawer */}
      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="no-print lg:hidden fixed inset-0 z-50 bg-[#1F1917]/40 backdrop-blur-[2px] flex items-end"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0.9 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="w-full max-h-[86dvh] overflow-y-auto bg-[#FFFDFB] rounded-t-3xl border-t border-[#D8C7B9] p-5 safe-pb"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E2D4C8] mb-4">
                <div>
                  <h2 className="font-diary text-lg font-semibold text-[#1F1917]">
                    Study Nook ♡ Sections
                  </h2>
                  <p className="text-xs text-[#524642]">Jump to any of the 12 workspace sections</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-[#423834] hover:bg-[#EFE3D7]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  const badge =
                    item.id === 'backlogs' && backlogs.length > 0
                      ? backlogs.length
                      : item.id === 'doubts' && openDoubtsCount > 0
                        ? openDoubtsCount
                        : null;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      className={`min-h-[52px] flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium border transition-colors ${
                        isActive
                          ? 'bg-[#FCE8EE] border-[#E3A8BB] text-[#5A172D]'
                          : 'bg-[#F5EDE4] border-[#D8C7B9] text-[#2D2522]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon className="h-4 w-4 shrink-0 text-[#B84A6E]" />
                        <span className="truncate">{item.shortLabel}</span>
                      </span>
                      {badge !== null ? (
                        <span className="rounded-full bg-[#F7CEDB] text-[#6E1F39] px-1.5 py-0.5 text-[10px] font-bold">
                          {badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 pt-3 border-t border-[#E2D4C8] flex items-center justify-between gap-2">
                <span className="text-xs text-[#524642] truncate">
                  {meta.userEmail || 'Authorised Owner'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void logout();
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#FCE8EE] border border-[#E3A8BB] px-3.5 py-2 text-xs font-semibold text-[#6E1F39]"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <NotificationModal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        unreadNotifications={unreadNotifications}
      />

      {/* Floating Toasts */}
      {toasts.length > 0 ? (
        <div className="no-print fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto sm:w-96 z-50 space-y-2 pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm shadow-lg border ${
                t.kind === 'error'
                  ? 'bg-[#FCE8EE] border-[#E8A5B8] text-[#5A172D]'
                  : t.kind === 'success'
                    ? 'bg-[#EFF5EF] border-[#B7D2B3] text-[#17361D]'
                    : 'bg-[#EFE8FA] border-[#D2C2EC] text-[#4E3972]'
              }`}
            >
              <span className="flex items-center gap-2">
                {t.kind === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{t.text}</span>
              </span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-xs opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
