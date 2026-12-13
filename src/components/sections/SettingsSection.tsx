'use client';

import React, { useEffect, useState } from 'react';
import {
  BellRing,
  Cloud,
  Download,
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  exportEntityCsv,
  exportFullJsonBackup,
  exportLecturesCsv,
} from '@/lib/export-utils';
import type {
  NotificationSettings,
  StudyNookDatabase,
  StudySettings,
} from '@/types/study-nook';
import {
  getNotificationPermissionState,
  sendNativeNotification,
} from '../NotificationCenter';
import { useStudyNook } from '../StudyNookProvider';
import { DiaryCard, PrimaryButton, SectionHeader, SoftButton } from '../ui';

function ProfileSettingsForm({ settings }: { settings: StudySettings }) {
  const { dispatch, saving } = useStudyNook();
  const [studentName, setStudentName] = useState(settings.student_name);
  const [examName, setExamName] = useState(settings.exam_name);
  const [examDate, setExamDate] = useState(settings.exam_date);
  const [calendarStartDate, setCalendarStartDate] = useState(settings.calendar_start_date);
  const [dailyGoalHours, setDailyGoalHours] = useState(String(settings.daily_study_goal_hours));

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const hours = Number(dailyGoalHours);
    await dispatch(
      {
        type: 'update_settings',
        payload: {
          student_name: studentName,
          exam_name: examName,
          exam_date: examDate,
          calendar_start_date: calendarStartDate,
          daily_study_goal_hours: Number.isNaN(hours) ? 8 : hours,
        },
      },
      'Settings saved ♡'
    );
  }

  return (
    <form onSubmit={handleSaveSettings} className="space-y-3.5">
      <div>
        <label className="block text-xs font-medium text-[#423834] mb-1">Student Name</label>
        <input
          type="text"
          required
          value={studentName}
          onChange={(e) => setStudentName(e.target.value)}
          className="diary-input w-full px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#423834] mb-1">
          Target Examination Title
        </label>
        <input
          type="text"
          required
          value={examName}
          onChange={(e) => setExamName(e.target.value)}
          className="diary-input w-full px-3 py-2"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#423834] mb-1">
            Exam Target Date
          </label>
          <input
            type="date"
            required
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="diary-input w-full px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#423834] mb-1">
            Calendar Day 1
          </label>
          <input
            type="date"
            required
            value={calendarStartDate}
            onChange={(e) => setCalendarStartDate(e.target.value)}
            className="diary-input w-full px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#423834] mb-1">
            Daily Goal (hrs)
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            max="24"
            value={dailyGoalHours}
            onChange={(e) => setDailyGoalHours(e.target.value)}
            className="diary-input w-full px-3 py-2"
          />
        </div>
      </div>

      <PrimaryButton type="submit" disabled={saving}>
        <Save className="h-4 w-4" /> Save Profile Settings
      </PrimaryButton>
    </form>
  );
}

function NotificationSettingsForm({
  notifications,
}: {
  notifications: NotificationSettings;
}) {
  const { dispatch, saving, notify } = useStudyNook();
  const [browserEnabled, setBrowserEnabled] = useState(notifications.browser_enabled);
  const [soundEnabled, setSoundEnabled] = useState(notifications.sound_enabled);
  const [winterSnowEnabled, setWinterSnowEnabled] = useState(
    notifications.winter_snow_enabled ?? true
  );
  const [morningTime, setMorningTime] = useState(notifications.morning_digest_time);
  const [eveningTime, setEveningTime] = useState(notifications.evening_nudge_time);
  const [leadMinutes, setLeadMinutes] = useState(String(notifications.class_lead_minutes));
  const [notifyClasses, setNotifyClasses] = useState(notifications.notify_classes);
  const [notifyUpdates, setNotifyUpdates] = useState(notifications.notify_updates);
  const [notifyBacklogs, setNotifyBacklogs] = useState(notifications.notify_backlogs);
  const [notifyTasksDoubts, setNotifyTasksDoubts] = useState(notifications.notify_tasks_doubts);
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>('default');

  useEffect(() => {
    const id = window.setTimeout(() => {
      setPerm(getNotificationPermissionState());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  async function handleSaveNotifications(e: React.FormEvent) {
    e.preventDefault();
    const lead = Number(leadMinutes);
    await dispatch(
      {
        type: 'update_settings',
        payload: {
          notifications: {
            browser_enabled: browserEnabled,
            sound_enabled: soundEnabled,
            winter_snow_enabled: winterSnowEnabled,
            morning_digest_time: morningTime,
            evening_nudge_time: eveningTime,
            class_lead_minutes: Number.isNaN(lead) ? 15 : Math.max(0, Math.min(180, lead)),
            notify_classes: notifyClasses,
            notify_updates: notifyUpdates,
            notify_backlogs: notifyBacklogs,
            notify_tasks_doubts: notifyTasksDoubts,
          },
        },
      },
      'Notification preferences saved ♡'
    );
  }

  async function handleRequestPermission() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      notify(
        'info',
        'Browser push notifications require adding Study Nook to Home Screen on iPhone, or a modern desktop browser.'
      );
      return;
    }
    const res = await Notification.requestPermission();
    setPerm(res);
    if (res === 'granted') {
      setBrowserEnabled(true);
      await dispatch(
        {
          type: 'update_settings',
          payload: { notifications: { browser_enabled: true } },
        },
        'Browser notifications enabled ♡'
      );
      sendNativeNotification(
        'Study Nook ♡ Notifications Enabled',
        'You will get alerts for classes, tests, backlogs, weekly goals, and doubts.',
        soundEnabled
      );
    } else {
      notify('error', 'Browser blocked notification permission. In-app bell alerts stay active.');
    }
  }

  return (
    <form onSubmit={handleSaveNotifications} className="space-y-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#423834] mb-1">
            Morning Class Brief
          </label>
          <input
            type="time"
            value={morningTime}
            onChange={(e) => setMorningTime(e.target.value)}
            className="diary-input w-full px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#423834] mb-1">
            Evening Diary Nudge
          </label>
          <input
            type="time"
            value={eveningTime}
            onChange={(e) => setEveningTime(e.target.value)}
            className="diary-input w-full px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#423834] mb-1">
            Before Class (mins)
          </label>
          <input
            type="number"
            min="0"
            max="180"
            value={leadMinutes}
            onChange={(e) => setLeadMinutes(e.target.value)}
            className="diary-input w-full px-3 py-2"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#2D2522] pt-1">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={notifyClasses}
            onChange={(e) => setNotifyClasses(e.target.checked)}
            className="h-4 w-4 rounded accent-[#B84A6E]"
          />
          Today & Tomorrow Classes
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={notifyUpdates}
            onChange={(e) => setNotifyUpdates(e.target.checked)}
            className="h-4 w-4 rounded accent-[#B84A6E]"
          />
          Sunday Tests, Doubt & QB Sessions
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={notifyBacklogs}
            onChange={(e) => setNotifyBacklogs(e.target.checked)}
            className="h-4 w-4 rounded accent-[#B84A6E]"
          />
          Overdue Backlog Alerts
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={notifyTasksDoubts}
            onChange={(e) => setNotifyTasksDoubts(e.target.checked)}
            className="h-4 w-4 rounded accent-[#B84A6E]"
          />
          Weekly Goals & Open Doubts
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={browserEnabled}
            onChange={(e) => setBrowserEnabled(e.target.checked)}
            className="h-4 w-4 rounded accent-[#B84A6E]"
          />
          Desktop / Phone Popups
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => setSoundEnabled(e.target.checked)}
            className="h-4 w-4 rounded accent-[#B84A6E]"
          />
          Gentle Chime Sound
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer sm:col-span-2">
          <input
            type="checkbox"
            checked={winterSnowEnabled}
            onChange={(e) => setWinterSnowEnabled(e.target.checked)}
            className="h-4 w-4 rounded accent-[#7C56BE]"
          />
          Seasonal Winter Atmosphere (Subtle Falling Snowflakes ❄️)
        </label>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <PrimaryButton type="submit" disabled={saving}>
          <Save className="h-4 w-4" /> Save Reminder Settings
        </PrimaryButton>
        {perm !== 'granted' ? (
          <SoftButton type="button" onClick={handleRequestPermission}>
            <BellRing className="h-4 w-4" /> Allow Device Notifications
          </SoftButton>
        ) : null}
        <SoftButton
          type="button"
          onClick={() => {
            notify('success', 'Test reminder sent ♡');
            sendNativeNotification(
              'Study Nook ♡ — Test Notification',
              'Your class, test, backlog, and doubt reminders are active.',
              soundEnabled
            );
          }}
        >
          <Volume2 className="h-4 w-4" /> Test Notification
        </SoftButton>
      </div>
    </form>
  );
}

export function SettingsSection() {
  const { db, meta, todayISO, dispatch, notify, logout } = useStudyNook();
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');

  async function handleJsonFileRestore(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<StudyNookDatabase>;
      await dispatch(
        { type: 'restore_backup', mode: restoreMode, backup: parsed },
        `Backup ${restoreMode === 'replace' ? 'restored' : 'merged'} successfully ♡`
      );
    } catch {
      notify('error', 'Could not parse JSON backup file.');
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Settings & Backup"
        subtitle="Personalise your CA Intermediate exam profile, export CSV/JSON backups, and manage Supabase cloud synchronization."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Profile & Calendar System Settings */}
        <DiaryCard>
          <h3 className="font-diary text-xl font-semibold text-[#1F1917] mb-1">
            Study Profile & Exam Dates
          </h3>
          <p className="text-xs text-[#524642] mb-4">
            Calendar Day 1 defaults to 16 November 2026 and counts every day including Sundays.
          </p>

          <ProfileSettingsForm key={db.settings.updated_at} settings={db.settings} />
        </DiaryCard>

        {/* Cloud Sync & Supabase Status */}
        <DiaryCard>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="font-diary text-xl font-semibold text-[#1F1917]">
              Owner Account & Cloud Sync
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CCE3CA] text-[#17361D] px-3 py-1 text-xs font-semibold">
              <Cloud className="h-3.5 w-3.5" />{' '}
              {meta.mode === 'local-trial' ? 'Local Trial Active' : 'Supabase Active'}
            </span>
          </div>

          <div className="space-y-3 text-sm text-[#362E2B]">
            <p>
              Signed in as <strong>{meta.userEmail}</strong>.{' '}
              {meta.mode === 'local-trial'
                ? 'All lectures, backlogs, notes, doubts, and schedule updates persist locally in data/study-nook-db.json and migrate automatically when you add Supabase keys.'
                : 'All lectures, backlogs, notes, doubts, and schedule updates sync securely via Supabase PostgreSQL with single-owner Row-Level Security.'}
            </p>
            <div className="rounded-xl bg-[#EFE8FA] border border-[#BFA9E4] px-3 py-2 text-xs text-[#2F1B54] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#7C56BE]" />
              <span>Multi-device login supported for your authorised owner account only.</span>
            </div>
            <SoftButton type="button" onClick={() => void logout()}>
              <LogOut className="h-4 w-4" /> Sign Out Securely
            </SoftButton>
          </div>
        </DiaryCard>

        {/* Export & Backup */}
        <DiaryCard>
          <h3 className="font-diary text-xl font-semibold text-[#1F1917] mb-1">
            Export & Backup
          </h3>
          <p className="text-xs text-[#524642] mb-4">
            Download a complete JSON backup or spreadsheet-ready CSV exports anytime.
          </p>

          <div className="space-y-3">
            <PrimaryButton
              type="button"
              onClick={() => exportFullJsonBackup(db, todayISO)}
              className="w-full"
            >
              <Download className="h-4 w-4" /> Download Full JSON Backup
            </PrimaryButton>

            <div className="grid grid-cols-2 gap-2">
              <SoftButton type="button" onClick={() => exportLecturesCsv(db, todayISO)}>
                <Download className="h-4 w-4" /> Lectures CSV
              </SoftButton>
              <SoftButton
                type="button"
                onClick={() => exportEntityCsv('doubts', db, todayISO)}
              >
                <Download className="h-4 w-4" /> Doubts CSV
              </SoftButton>
              <SoftButton
                type="button"
                onClick={() => exportEntityCsv('weekly_tasks', db, todayISO)}
              >
                <Download className="h-4 w-4" /> Weekly Tasks CSV
              </SoftButton>
              <SoftButton
                type="button"
                onClick={() => exportEntityCsv('schedule_updates', db, todayISO)}
              >
                <Download className="h-4 w-4" /> Updates CSV
              </SoftButton>
              <SoftButton
                type="button"
                onClick={() => exportEntityCsv('notes', db, todayISO)}
                className="col-span-2"
              >
                <Download className="h-4 w-4" /> My Notes CSV
              </SoftButton>
            </div>
          </div>
        </DiaryCard>

        {/* Restore & Reset */}
        <DiaryCard>
          <h3 className="font-diary text-xl font-semibold text-[#1F1917] mb-1">
            Restore Backup & Reset
          </h3>
          <p className="text-xs text-[#524642] mb-4">
            Restore from a previously exported Study Nook JSON backup file.
          </p>

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'merge'}
                  onChange={() => setRestoreMode('merge')}
                  className="accent-[#B84A6E]"
                />
                Merge with existing data
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'replace'}
                  onChange={() => setRestoreMode('replace')}
                  className="accent-[#B84A6E]"
                />
                Replace everything
              </label>
            </div>

            <label className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#EFE3D7] hover:bg-[#EDE2D8] border border-[#CDB9A8] text-[#2D2522] font-medium text-sm px-4 py-2 cursor-pointer w-full">
              <Upload className="h-4 w-4" />
              <span>Choose JSON Backup File</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleJsonFileRestore}
                className="sr-only"
              />
            </label>

            <div className="pt-3 border-t border-[#E2D4C8]">
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Reset all progress, custom notes, doubts, and weekly tasks back to the official source schedules? Export a JSON backup first if needed.'
                    )
                  ) {
                    void dispatch(
                      { type: 'reset_database' },
                      'Study Nook reset to clean official source schedules.'
                    );
                  }
                }}
                className="min-h-[40px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FCE8EE] hover:bg-[#F7CEDB] border border-[#E3A8BB] text-[#6E1F39] text-sm font-medium px-4 py-2"
              >
                <RotateCcw className="h-4 w-4" /> Reset Workspace Data
              </button>
            </div>
          </div>
        </DiaryCard>

        {/* Notifications & Class Reminders */}
        <DiaryCard className="lg:col-span-2">
          <h3 className="font-diary text-xl font-semibold text-[#1F1917] mb-1 flex items-center gap-2">
            <BellRing className="h-5 w-5 text-[#B84A6E]" />
            Notifications & Class Reminders
          </h3>
          <p className="text-xs text-[#524642] mb-4">
            Get alerts before scheduled classes (07:45 AM / 08:00 AM / 7 PM Doubt / 8 PM QB), Sunday tests, backlogs, weekly goals, and unresolved doubts.
          </p>
          <NotificationSettingsForm
            key={db.settings.updated_at}
            notifications={db.settings.notifications}
          />
        </DiaryCard>
      </div>
    </div>
  );
}
