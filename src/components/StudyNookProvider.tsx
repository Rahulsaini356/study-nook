'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_CALENDAR_START_DATE,
  getLocalTodayISO,
  isLectureBacklog,
} from '@/lib/date-utils';
import { createEmptyShellDatabase } from '@/lib/default-data';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { StudyAction } from '@/types/actions';
import type {
  Lecture,
  NavSectionId,
  StorageMeta,
  StudyNookDatabase,
  Subject,
} from '@/types/study-nook';

export interface ToastMessage {
  id: string;
  kind: 'success' | 'error' | 'info';
  text: string;
}

interface StudyNookContextValue {
  db: StudyNookDatabase;
  meta: StorageMeta;
  loading: boolean;
  saving: boolean;
  activeSection: NavSectionId;
  setActiveSection: (sec: NavSectionId) => void;
  selectedDate: string;
  setSelectedDate: (iso: string) => void;
  todayISO: string;
  subjectsById: Map<string, Subject>;
  backlogs: Lecture[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (kind: ToastMessage['kind'], text: string) => void;
  dispatch: (action: StudyAction, successMessage?: string) => Promise<boolean>;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const StudyNookContext = createContext<StudyNookContextValue | null>(null);

const INITIAL_META: StorageMeta = {
  mode: 'supabase',
  supabaseConfigured: false,
  localTrialConfigured: false,
  ownerConfigured: false,
  userEmail: null,
  userId: null,
  authError: null,
};

export function StudyNookProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<StudyNookDatabase>(() => createEmptyShellDatabase());
  const [meta, setMeta] = useState<StorageMeta>(INITIAL_META);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [todayISO, setTodayISO] = useState<string>(DEFAULT_CALENDAR_START_DATE);
  const [selectedDate, setSelectedDate] = useState<string>(DEFAULT_CALENDAR_START_DATE);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (kind: ToastMessage['kind'], text: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const applyUnauthenticatedState = useCallback((nextMeta?: StorageMeta | null, errMsg?: string | null) => {
    setDb(createEmptyShellDatabase());
    setMeta({
      mode: nextMeta?.mode ?? 'supabase',
      supabaseConfigured: nextMeta?.supabaseConfigured ?? false,
      localTrialConfigured: nextMeta?.localTrialConfigured ?? false,
      ownerConfigured: nextMeta?.ownerConfigured ?? false,
      userEmail: null,
      userId: null,
      authError: errMsg ?? nextMeta?.authError ?? null,
    });
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      const data = await res.json();
      if (res.status === 401 || res.status === 403) {
        applyUnauthenticatedState(
          data.meta,
          res.status === 403 ? data.error : null
        );
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load Study Nook.');
      }
      const localToday = getLocalTodayISO();
      setDb(data.db);
      setMeta(data.meta);
      setTodayISO(localToday);
      setSelectedDate((prev) =>
        prev === DEFAULT_CALENDAR_START_DATE ? localToday : prev
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Unable to connect to Study Nook storage.'
      );
    } finally {
      setLoading(false);
    }
  }, [applyUnauthenticatedState, notify]);

  useEffect(() => {
    let active = true;
    fetch('/api/state', { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (res.status === 401 || res.status === 403) {
          applyUnauthenticatedState(
            data.meta,
            res.status === 403 ? data.error : null
          );
          return;
        }
        if (!res.ok) {
          throw new Error(data.error || 'Failed to load Study Nook.');
        }
        const localToday = getLocalTodayISO();
        setDb(data.db);
        setMeta(data.meta);
        setTodayISO(localToday);
        setSelectedDate((prev) =>
          prev === DEFAULT_CALENDAR_START_DATE ? localToday : prev
        );
      })
      .catch((err) => {
        if (!active) return;
        notify(
          'error',
          err instanceof Error ? err.message : 'Unable to connect to Study Nook storage.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyUnauthenticatedState, notify]);

  // Keep Supabase session refreshed in the background so the owner does not have to log in repeatedly
  useEffect(() => {
    if (!meta.supabaseConfigured || !meta.userId) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    void supabase.auth.startAutoRefresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void supabase.auth.getSession();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      void supabase.auth.stopAutoRefresh();
    };
  }, [meta.supabaseConfigured, meta.userId]);

  const dispatch = useCallback(
    async (action: StudyAction, successMessage?: string): Promise<boolean> => {
      setSaving(true);
      try {
        const sendRequest = () =>
          fetch('/api/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(action),
          });

        let res = await sendRequest();
        if (res.status === 401 && meta.supabaseConfigured) {
          const supabase = createSupabaseBrowserClient();
          if (supabase) {
            const { data: refreshed } = await supabase.auth.refreshSession();
            if (refreshed.session) {
              res = await sendRequest();
            }
          }
        }

        const data = await res.json();
        if (res.status === 401 || res.status === 403) {
          applyUnauthenticatedState(meta, data.error || 'Session expired. Please sign in again.');
          notify('error', data.error || 'Session expired. Please sign in again.');
          return false;
        }
        if (!res.ok) {
          throw new Error(data.error || 'Could not save changes.');
        }
        setDb(data.db);
        if (data.meta) setMeta(data.meta);
        if (successMessage) {
          notify('success', successMessage);
        }
        return true;
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Failed to save change.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [applyUnauthenticatedState, meta, notify]
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    } finally {
      setDb(createEmptyShellDatabase());
      setMeta((prev) => ({
        ...prev,
        userEmail: null,
        userId: null,
        authError: null,
      }));
      setActiveSection('dashboard');
      notify('info', 'Signed out securely ♡');
    }
  }, [notify]);

  const subjectsById = useMemo(
    () => new Map(db.subjects.map((s) => [s.id, s])),
    [db.subjects]
  );

  const backlogs = useMemo(
    () =>
      db.lectures
        .filter((l) => isLectureBacklog(l, todayISO))
        .sort((a, b) => (a.scheduled_date ?? '').localeCompare(b.scheduled_date ?? '')),
    [db.lectures, todayISO]
  );

  const value: StudyNookContextValue = {
    db,
    meta,
    loading,
    saving,
    activeSection,
    setActiveSection,
    selectedDate,
    setSelectedDate,
    todayISO,
    subjectsById,
    backlogs,
    toasts,
    dismissToast,
    notify,
    dispatch,
    refresh,
    logout,
  };

  return (
    <StudyNookContext.Provider value={value}>{children}</StudyNookContext.Provider>
  );
}

export function useStudyNook() {
  const ctx = useContext(StudyNookContext);
  if (!ctx) {
    throw new Error('useStudyNook must be used inside StudyNookProvider');
  }
  return ctx;
}
