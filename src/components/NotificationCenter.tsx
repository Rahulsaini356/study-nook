'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellRing,
  BookOpen,
  Calendar,
  Check,
  CheckCheck,
  HelpCircle,
  Sparkles,
  Target,
  Volume2,
  X,
} from 'lucide-react';
import {
  buildStudyNotifications,
  hhmmToMinutes,
  playSoftReminderChime,
  type StudyNotification,
} from '@/lib/notifications';
import { useStudyNook } from './StudyNookProvider';
import { PrimaryButton, SoftButton, SubjectBadge } from './ui';

export function sendNativeNotification(title: string, body: string, playSound: boolean) {
  if (playSound) {
    playSoftReminderChime();
  }
  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    try {
      new Notification(title, {
        body,
        tag: `study-nook-${title.slice(0, 32)}`,
      });
    } catch {
      // Mobile browsers may require ServiceWorkerRegistration
    }
  }
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function useNotificationScheduler() {
  const { db, todayISO, notify } = useStudyNook();
  const firedRef = useRef<Set<string>>(new Set());

  const notifications = useMemo(
    () => buildStudyNotifications(db, todayISO),
    [db, todayISO]
  );

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.isDismissed),
    [notifications]
  );

  useEffect(() => {
    const prefs = db.settings.notifications;

    function checkSchedule() {
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();

      // 1. Morning Digest
      if (prefs.morning_digest_time) {
        const digestMins = hhmmToMinutes(prefs.morning_digest_time);
        const digestKey = `${todayISO}::digest::${prefs.morning_digest_time}`;
        if (
          nowMins >= digestMins &&
          nowMins <= digestMins + 5 &&
          !firedRef.current.has(digestKey)
        ) {
          firedRef.current.add(digestKey);
          const classCount = unreadNotifications.filter((n) => n.category === 'class').length;
          const updCount = unreadNotifications.filter(
            (n) => n.category === 'schedule_update'
          ).length;
          if (classCount > 0 || updCount > 0) {
            const msg = `Today: ${classCount} class(es) & ${updCount} test/update(s) scheduled.`;
            notify('info', `Study Nook Morning Brief: ${msg}`);
            if (prefs.browser_enabled) {
              sendNativeNotification(
                'Study Nook ♡ — Today’s Study Plan',
                msg,
                prefs.sound_enabled
              );
            }
          }
        }
      }

      // 2. Class & Schedule Update Lead-Time Reminders
      const lead = Math.max(0, prefs.class_lead_minutes ?? 15);
      for (const item of unreadNotifications) {
        if (!item.timeHHMM) continue;
        if (item.category !== 'class' && item.category !== 'schedule_update') continue;
        const startMins = hhmmToMinutes(item.timeHHMM);
        const triggerMins = startMins - lead;
        const fireKey = `${todayISO}::lead::${item.key}`;
        if (
          nowMins >= triggerMins &&
          nowMins <= startMins + 2 &&
          !firedRef.current.has(fireKey)
        ) {
          firedRef.current.add(fireKey);
          notify('info', `Reminder: ${item.title} (${item.timeHHMM})`);
          if (prefs.browser_enabled) {
            sendNativeNotification(
              `Starting soon (${item.timeHHMM}) — Study Nook ♡`,
              `${item.title}${item.body ? ` • ${item.body}` : ''}`,
              prefs.sound_enabled
            );
          }
        }
      }

      // 3. Evening Nudge
      if (prefs.evening_nudge_time) {
        const nudgeMins = hhmmToMinutes(prefs.evening_nudge_time);
        const nudgeKey = `${todayISO}::evening::${prefs.evening_nudge_time}`;
        if (
          nowMins >= nudgeMins &&
          nowMins <= nudgeMins + 5 &&
          !firedRef.current.has(nudgeKey)
        ) {
          firedRef.current.add(nudgeKey);
          const pendingToday = unreadNotifications.filter((n) => n.category === 'class').length;
          if (pendingToday > 0) {
            const msg = `${pendingToday} class(es) from today still pending. Log your study diary too ♡`;
            notify('info', msg);
            if (prefs.browser_enabled) {
              sendNativeNotification(
                'Study Nook ♡ — Evening Check-In',
                msg,
                prefs.sound_enabled
              );
            }
          }
        }
      }
    }

    checkSchedule();
    const timer = window.setInterval(checkSchedule, 30_000);
    return () => window.clearInterval(timer);
  }, [db.settings.notifications, todayISO, unreadNotifications, notify]);

  return { notifications, unreadNotifications };
}

export function NotificationBellButton({
  unreadCount,
  onClick,
}: {
  unreadCount: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Notifications (${unreadCount} unread)`}
      className="relative min-h-[42px] min-w-[42px] rounded-xl bg-[#EFE3D7] hover:bg-[#E4D3C4] border border-[#CDB9A8] flex items-center justify-center text-[#2D2522] transition-colors shrink-0"
    >
      {unreadCount > 0 ? (
        <BellRing className="h-4 w-4 text-[#B84A6E]" />
      ) : (
        <Bell className="h-4 w-4" />
      )}
      {unreadCount > 0 ? (
        <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#B84A6E] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      ) : null}
    </button>
  );
}

export function NotificationModal({
  open,
  onClose,
  notifications,
  unreadNotifications,
}: {
  open: boolean;
  onClose: () => void;
  notifications: StudyNotification[];
  unreadNotifications: StudyNotification[];
}) {
  const { db, setActiveSection, setSelectedDate, dispatch, notify, saving } = useStudyNook();
  const [filterTab, setFilterTab] = useState<'unread' | 'all'>('unread');
  const [permState, setPermState] = useState<NotificationPermission | 'unsupported'>('default');

  useEffect(() => {
    const id = window.setTimeout(() => {
      setPermState(getNotificationPermissionState());
    }, 0);
    return () => window.clearTimeout(id);
  }, [open]);

  if (!open) return null;

  const visibleList = filterTab === 'unread' ? unreadNotifications : notifications;

  async function handleEnableBrowserAlerts() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      notify(
        'info',
        'Browser notifications are unavailable here. In-app reminders remain active! On iPhone, add Study Nook to Home Screen.'
      );
      setPermState('unsupported');
      return;
    }

    const res = await Notification.requestPermission();
    setPermState(res);
    if (res === 'granted') {
      await dispatch(
        {
          type: 'update_settings',
          payload: { notifications: { browser_enabled: true } },
        },
        'Device notifications enabled ♡'
      );
      sendNativeNotification(
        'Study Nook ♡ Reminders Active',
        'You will now receive class, test, and backlog alerts.',
        db.settings.notifications.sound_enabled
      );
    } else {
      notify(
        'error',
        'Notification permission was blocked by browser settings. In-app bell alerts still work!'
      );
    }
  }

  function handleSendTestAlert() {
    const first = unreadNotifications[0];
    const title = first ? first.title : 'Study Nook ♡ Reminder Test';
    const body = first
      ? first.body
      : 'Class, test, and backlog alerts are working properly.';
    notify('success', `Test Alert: ${title}`);
    sendNativeNotification(
      `Study Nook ♡ — ${title}`,
      body,
      db.settings.notifications.sound_enabled
    );
  }

  function handleOpenNotification(item: StudyNotification) {
    if (item.targetDate) {
      setSelectedDate(item.targetDate);
    }
    setActiveSection(item.targetSection);
    onClose();
  }

  function renderIcon(cat: StudyNotification['category']) {
    switch (cat) {
      case 'class':
        return <BookOpen className="h-4 w-4 text-[#7C56BE]" />;
      case 'schedule_update':
        return <Sparkles className="h-4 w-4 text-[#B84A6E]" />;
      case 'backlog':
        return <AlertCircle className="h-4 w-4 text-[#B84A6E]" />;
      case 'weekly_task':
        return <Target className="h-4 w-4 text-[#4E8956]" />;
      case 'doubt':
        return <HelpCircle className="h-4 w-4 text-[#7C56BE]" />;
      default:
        return <Calendar className="h-4 w-4 text-[#524642]" />;
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1917]/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] flex flex-col bg-[#FFFFFF] border border-[#D8C7B9] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-[#E2D4C8] flex items-start justify-between gap-3 bg-[#F5EDE4]/60">
          <div>
            <h3 className="font-diary text-xl font-semibold text-[#1F1917] flex items-center gap-2">
              <BellRing className="h-5 w-5 text-[#B84A6E]" />
              Notifications & Class Alerts
            </h3>
            <p className="text-xs text-[#524642] mt-0.5">
              Live reminders for today&apos;s classes, Sunday tests, backlogs, weekly goals & doubts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-[#524642] hover:bg-[#EFE3D7]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-3 border-b border-[#E2D4C8] bg-[#F3EDFC]/70 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#2F1B54]">
            <span className="font-semibold">Device Push: </span>
            {permState === 'granted' ? (
              <span className="text-[#1D4224] font-semibold">Enabled</span>
            ) : permState === 'denied' ? (
              <span className="text-[#6E1F39] font-semibold">
                Blocked in browser (In-app active)
              </span>
            ) : permState === 'unsupported' ? (
              <span>In-app active (Add to Home Screen on iPhone)</span>
            ) : (
              <span>Click Enable for desktop/phone popups</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {permState !== 'granted' && permState !== 'unsupported' ? (
              <PrimaryButton
                type="button"
                onClick={handleEnableBrowserAlerts}
                className="min-h-[34px] text-xs px-3 py-1"
              >
                Enable Push Alerts
              </PrimaryButton>
            ) : null}
            <SoftButton
              type="button"
              onClick={handleSendTestAlert}
              className="min-h-[34px] text-xs px-3 py-1"
            >
              <Volume2 className="h-3.5 w-3.5" /> Test Alert
            </SoftButton>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-2.5 border-b border-[#E2D4C8] flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setFilterTab('unread')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                filterTab === 'unread'
                  ? 'bg-[#FCE8EE] text-[#6E1F39] border border-[#E3A8BB]'
                  : 'text-[#524642] hover:bg-[#F5EDE4]'
              }`}
            >
              Active ({unreadNotifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                filterTab === 'all'
                  ? 'bg-[#FCE8EE] text-[#6E1F39] border border-[#E3A8BB]'
                  : 'text-[#524642] hover:bg-[#F5EDE4]'
              }`}
            >
              All ({notifications.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            {unreadNotifications.length > 0 ? (
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void dispatch(
                    {
                      type: 'dismiss_notifications',
                      keys: unreadNotifications.map((n) => n.key),
                    },
                    'All notifications marked read.'
                  )
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6E1F39] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            ) : db.settings.notifications.dismissed_keys.length > 0 ? (
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void dispatch(
                    { type: 'dismiss_notifications', keys: [], clear_all: true },
                    'Restored dismissed reminders.'
                  )
                }
                className="text-xs font-semibold text-[#524642] hover:underline"
              >
                Restore dismissed
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {visibleList.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCheck className="h-8 w-8 text-[#4E8956] mx-auto mb-2" />
              <p className="font-diary text-lg font-semibold text-[#1F1917]">
                All caught up ♡
              </p>
              <p className="text-xs text-[#524642] mt-1">
                No unread class, test, backlog, or doubt alerts right now.
              </p>
            </div>
          ) : (
            visibleList.map((item) => (
              <div
                key={item.key}
                className={`rounded-2xl border p-3.5 transition-colors flex items-start justify-between gap-3 ${
                  item.isDismissed
                    ? 'bg-[#F5EDE4]/50 border-[#E2D4C8] opacity-65'
                    : item.priority === 'high'
                      ? 'bg-[#FCE8EE]/65 border-[#E3A8BB]'
                      : 'bg-[#FFFFFF] border-[#D8C7B9]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleOpenNotification(item)}
                  className="flex items-start gap-3 text-left min-w-0 flex-1"
                >
                  <div className="mt-0.5 h-8 w-8 rounded-xl bg-[#FFFFFF] border border-[#D8C7B9] flex items-center justify-center shrink-0">
                    {renderIcon(item.category)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      {item.subject ? <SubjectBadge subject={item.subject} size="xs" /> : null}
                      {item.timeLabel ? (
                        <span className="rounded-full bg-[#EFE3D7] border border-[#CDB9A8] px-2 py-0.5 text-[10px] font-semibold text-[#2D2522]">
                          {item.timeLabel}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-[#1F1917] leading-snug">
                      {item.title}
                    </p>
                    {item.body ? (
                      <p className="text-xs text-[#524642] mt-0.5 leading-relaxed">
                        {item.body}
                      </p>
                    ) : null}
                  </div>
                </button>

                {!item.isDismissed ? (
                  <button
                    type="button"
                    aria-label="Dismiss notification"
                    onClick={() =>
                      void dispatch({
                        type: 'dismiss_notifications',
                        keys: [item.key],
                      })
                    }
                    className="min-h-[34px] min-w-[34px] rounded-xl hover:bg-[#EFE3D7] flex items-center justify-center text-[#524642] shrink-0"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            ))
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-[#E2D4C8] bg-[#F5EDE4]/50 flex items-center justify-between text-xs text-[#524642]">
          <span>
            Digest: <strong>{db.settings.notifications.morning_digest_time}</strong> • Class
            lead: <strong>{db.settings.notifications.class_lead_minutes}m</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              setActiveSection('settings');
              onClose();
            }}
            className="font-semibold text-[#6E1F39] hover:underline"
          >
            Reminder Settings →
          </button>
        </div>
      </div>
    </div>
  );
}
