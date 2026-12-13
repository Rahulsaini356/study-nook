'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Heart,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useStudyNook } from './StudyNookProvider';
import { DiaryCard, PrimaryButton, SoftButton } from './ui';

export function AuthGate() {
  const { meta, notify, refresh } = useStudyNook();
  const [view, setView] = useState<'login' | 'recover'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [recoverySentMsg, setRecoverySentMsg] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const authErr = params.get('auth_error');
      if (authErr === 'unauthorized') {
        setInlineError('Access denied. Only the authorised Study Nook owner can sign in.');
      } else if (authErr === 'invalid_link' || authErr === 'missing_code') {
        setInlineError('The password recovery link is invalid or expired. Please request a new one.');
      } else if (meta.authError) {
        setInlineError(meta.authError);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [meta.authError]);

  const authReady =
    (meta.supabaseConfigured && meta.ownerConfigured) ||
    (meta.localTrialConfigured && meta.ownerConfigured);
  const isLocalTrial = !meta.supabaseConfigured && meta.localTrialConfigured;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setInlineError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Sign in failed.');
      }
      setPassword('');
      notify('success', 'Welcome back to Study Nook ♡');
      await refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setInlineError(msg);
      notify('error', msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleRecover(e: React.FormEvent) {
    e.preventDefault();
    setInlineError(null);
    setRecoverySentMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not send recovery email.');
      }
      setRecoverySentMsg(
        data.message ||
          'If that matches the authorised owner account, a password recovery email has been sent.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Password recovery failed.';
      setInlineError(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center p-4 bg-gradient-to-br from-[#F5EDE4] via-[#F7EFEA] to-[#EFE8F6]">
      <DiaryCard className="w-full max-w-md p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="h-12 w-12 rounded-2xl bg-[#FCE8EE] border border-[#E3A8BB] flex items-center justify-center text-[#B84A6E] mb-3 shadow-xs">
            <Heart className="h-6 w-6 fill-[#F7CEDB]" />
          </div>
          <h1 className="font-diary text-2xl font-semibold text-[#1F1917]">
            Study Nook ♡
          </h1>
          <p className="text-xs sm:text-sm text-[#524642] mt-1">
            Private CA Intermediate study diary — single authorised owner access only.
          </p>
        </div>

        <div className="mb-4 rounded-2xl bg-[#EFE8FA] border border-[#BFA9E4] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#2F1B54]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#7C56BE]" />
          <span>
            {isLocalTrial
              ? 'Local Trial Owner Mode active (signed session cookie). Public signup and guest access are disabled.'
              : 'Protected by Supabase Auth. Public signup and guest access are disabled.'}
          </span>
        </div>

        {!authReady ? (
          <div className="mb-4 rounded-2xl bg-[#FCE8EE] border border-[#E3A8BB] p-3.5 text-xs text-[#5A172D] space-y-2 leading-relaxed">
            <p className="font-semibold flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Supabase & Owner Setup Required
            </p>
            <p>
              To protect your private records across all devices, configure these server environment variables in <code className="px-1 py-0.5 rounded bg-white/80">.env.local</code>:
            </p>
            <ul className="list-disc list-inside space-y-0.5 font-mono text-[11px]">
              {!meta.supabaseConfigured ? (
                <>
                  <li>NEXT_PUBLIC_SUPABASE_URL</li>
                  <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
                </>
              ) : null}
              {!meta.ownerConfigured ? (
                <>
                  <li>STUDY_NOOK_OWNER_EMAIL</li>
                  <li>STUDY_NOOK_OWNER_USERNAME (optional)</li>
                </>
              ) : null}
            </ul>
            <p>
              Your existing local data in <code className="px-1 py-0.5 rounded bg-white/80">data/study-nook-db.json</code> is preserved and migrates automatically on your first owner sign-in.
            </p>
          </div>
        ) : null}

        {inlineError ? (
          <div className="mb-4 rounded-xl bg-[#FCE8EE] border border-[#E3A8BB] px-3.5 py-2.5 text-xs font-medium text-[#6E1F39] flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{inlineError}</span>
          </div>
        ) : null}

        {recoverySentMsg ? (
          <div className="mb-4 rounded-xl bg-[#ECF5EC] border border-[#9EC29B] px-3.5 py-2.5 text-xs font-medium text-[#17361D] flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{recoverySentMsg}</span>
          </div>
        ) : null}

        {view === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Owner Username or Email
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-[#685A54] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  disabled={!authReady || busy}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your owner username or email"
                  className="diary-input w-full pl-10 pr-3.5 py-2.5 disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-[#423834]">
                  Password
                </label>
                <button
                  type="button"
                  disabled={!meta.supabaseConfigured || !meta.ownerConfigured}
                  onClick={() => {
                    setInlineError(null);
                    setRecoverySentMsg(null);
                    setView('recover');
                  }}
                  className="text-xs font-semibold text-[#6E1F39] hover:underline disabled:opacity-50"
                >
                  {isLocalTrial ? 'Email reset needs Supabase' : 'Forgot password?'}
                </button>
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#685A54] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  disabled={!authReady || busy}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="diary-input w-full pl-10 pr-3.5 py-2.5 disabled:opacity-60"
                />
              </div>
            </div>

            <PrimaryButton type="submit" disabled={!authReady || busy} className="w-full">
              <Sparkles className="h-4 w-4" />
              {busy ? 'Signing in...' : 'Sign In to Study Nook'}
            </PrimaryButton>

            <p className="text-[11px] text-center text-[#5A4D48]">
              Persistent stay-signed-in session enabled — stays logged in across browser &amp; phone restarts until you click Sign Out.
            </p>
          </form>
        ) : (
          <form onSubmit={handleRecover} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Owner Username or Email
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-[#685A54] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  disabled={!authReady || busy}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your owner username or email"
                  className="diary-input w-full pl-10 pr-3.5 py-2.5 disabled:opacity-60"
                />
              </div>
            </div>

            <PrimaryButton type="submit" disabled={!authReady || busy} className="w-full">
              {busy ? 'Sending recovery email...' : 'Send Password Recovery Link'}
            </PrimaryButton>

            <SoftButton
              type="button"
              onClick={() => {
                setInlineError(null);
                setRecoverySentMsg(null);
                setView('login');
              }}
              className="w-full text-xs"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Owner Sign In
            </SoftButton>
          </form>
        )}
      </DiaryCard>
    </div>
  );
}
