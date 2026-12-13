'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Heart, KeyRound, Lock } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { DiaryCard, PrimaryButton, SoftButton } from '@/components/ui';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      const id = window.setTimeout(() => {
        setChecking(false);
        setHasSession(false);
      }, 0);
      return () => window.clearTimeout(id);
    }

    supabase.auth
      .getUser()
      .then(({ data }) => {
        setHasSession(Boolean(data.user));
      })
      .finally(() => {
        setChecking(false);
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError('Supabase client is not configured.');
      return;
    }

    setBusy(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) throw updateErr;
      setSuccess(true);
      window.setTimeout(() => {
        router.push('/');
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center p-4 bg-gradient-to-br from-[#F5EDE4] via-[#F7EFEA] to-[#EFE8F6]">
      <DiaryCard className="w-full max-w-md p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="h-12 w-12 rounded-2xl bg-[#FCE8EE] border border-[#E3A8BB] flex items-center justify-center text-[#B84A6E] mb-3">
            <Heart className="h-6 w-6 fill-[#F7CEDB]" />
          </div>
          <h1 className="font-diary text-2xl font-semibold text-[#1F1917]">
            Update Owner Password ♡
          </h1>
          <p className="text-xs text-[#524642] mt-1">
            Set a strong new password for your personal Study Nook account.
          </p>
        </div>

        {checking ? (
          <p className="text-sm text-center text-[#524642] py-6">
            Verifying recovery session...
          </p>
        ) : !hasSession ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-[#6E1F39] bg-[#FCE8EE] border border-[#E3A8BB] rounded-2xl p-3.5">
              Recovery session expired or missing. Please request a fresh password recovery email from the login screen.
            </p>
            <Link href="/" className="block">
              <SoftButton type="button" className="w-full">
                <ArrowLeft className="h-4 w-4" /> Back to Sign In
              </SoftButton>
            </Link>
          </div>
        ) : success ? (
          <div className="space-y-4 text-center py-4">
            <CheckCircle2 className="h-10 w-10 text-[#4E8956] mx-auto" />
            <p className="text-sm font-semibold text-[#17361D]">
              Password updated successfully! Returning to Study Nook ♡...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <div className="rounded-xl bg-[#FCE8EE] border border-[#E3A8BB] px-3.5 py-2.5 text-xs font-medium text-[#6E1F39]">
                {error}
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                New Password (min 8 characters)
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#685A54] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="diary-input w-full pl-10 pr-3.5 py-2.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#423834] mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-[#685A54] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="diary-input w-full pl-10 pr-3.5 py-2.5"
                />
              </div>
            </div>

            <PrimaryButton type="submit" disabled={busy} className="w-full">
              {busy ? 'Updating Password...' : 'Save New Password'}
            </PrimaryButton>

            <Link href="/" className="block">
              <SoftButton type="button" className="w-full text-xs">
                <ArrowLeft className="h-4 w-4" /> Cancel & Return
              </SoftButton>
            </Link>
          </form>
        )}
      </DiaryCard>
    </div>
  );
}
