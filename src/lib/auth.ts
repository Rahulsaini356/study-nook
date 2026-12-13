import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { isSupabaseConfigured } from './supabase/config';

export const LOCAL_SESSION_COOKIE_NAME = 'study_nook_local_session';
const LOCAL_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 days

export interface OwnerConfig {
  ownerEmail: string | null;
  ownerUsername: string | null;
  ownerUserId: string | null;
}

export function getOwnerConfig(): OwnerConfig {
  const rawEmail = process.env.STUDY_NOOK_OWNER_EMAIL?.trim().toLowerCase() ?? '';
  const rawUsername = process.env.STUDY_NOOK_OWNER_USERNAME?.trim().toLowerCase() ?? '';
  const rawUserId = process.env.STUDY_NOOK_OWNER_USER_ID?.trim() ?? '';

  const ownerEmail =
    rawEmail && !rawEmail.includes('your-owner-email') ? rawEmail : null;
  const ownerUsername =
    rawUsername && !rawUsername.includes('your-owner-username') ? rawUsername : null;
  const ownerUserId =
    rawUserId && !rawUserId.includes('your-owner-uuid') ? rawUserId : null;

  return { ownerEmail, ownerUsername, ownerUserId };
}

export function isOwnerConfigured(): boolean {
  const { ownerEmail, ownerUserId } = getOwnerConfig();
  return Boolean(ownerEmail || ownerUserId);
}

export function isLocalTrialAuthEnabled(): boolean {
  if (isSupabaseConfigured()) {
    return false;
  }
  const flag = process.env.STUDY_NOOK_LOCAL_AUTH_ENABLED?.trim().toLowerCase();
  const hash = process.env.STUDY_NOOK_OWNER_PASSWORD_HASH?.trim() ?? '';
  const secret = process.env.STUDY_NOOK_SESSION_SECRET?.trim() ?? '';
  return (
    flag === 'true' &&
    isOwnerConfigured() &&
    hash.startsWith('scrypt:') &&
    hash.split(':').length === 3 &&
    secret.length >= 16
  );
}

export function verifyLocalTrialPassword(password: string): boolean {
  if (!isLocalTrialAuthEnabled() || !password) return false;
  const stored = process.env.STUDY_NOOK_OWNER_PASSWORD_HASH?.trim() ?? '';
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, saltHex, hashHex] = parts;
  if (!saltHex || !hashHex) return false;
  try {
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const derived = crypto.scryptSync(password, salt, expected.length);
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

interface LocalSessionPayload {
  sub: string;
  email: string;
  exp: number;
}

export function createLocalSessionToken(email: string): string | null {
  const secret = process.env.STUDY_NOOK_SESSION_SECRET?.trim() ?? '';
  if (secret.length < 16) return null;
  const payload: LocalSessionPayload = {
    sub: 'local-owner',
    email: email.trim().toLowerCase(),
    exp: Date.now() + LOCAL_SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyLocalSessionToken(
  token: string | null | undefined
): { sub: string; email: string } | null {
  if (!token || !isLocalTrialAuthEnabled()) return null;
  const secret = process.env.STUDY_NOOK_SESSION_SECRET?.trim() ?? '';
  if (secret.length < 16) return null;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(encoded)
      .digest('base64url');
    const actualBuf = Buffer.from(sig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (
      actualBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(actualBuf, expectedBuf)
    ) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<LocalSessionPayload>;
    if (
      !parsed ||
      typeof parsed.email !== 'string' ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }

    if (!isAuthorizedOwner({ id: parsed.sub, email: parsed.email })) {
      return null;
    }

    return { sub: parsed.sub, email: parsed.email };
  } catch {
    return null;
  }
}

export function isHttpsRequest(request: NextRequest): boolean {
  const forwarded = request.headers.get('x-forwarded-proto');
  if (forwarded) {
    return forwarded.split(',')[0].trim().toLowerCase() === 'https';
  }
  return request.nextUrl.protocol === 'https:';
}

export function getLocalSessionMaxAgeSeconds(): number {
  return LOCAL_SESSION_MAX_AGE_SECONDS;
}

export function resolveAuthorizedLoginEmail(identifier: string):
  | { ok: true; email: string }
  | { ok: false; status: number; error: string } {
  const cleaned = identifier.trim().toLowerCase();
  if (!cleaned) {
    return {
      ok: false,
      status: 400,
      error: 'Please enter your owner username or email.',
    };
  }

  const { ownerEmail, ownerUsername } = getOwnerConfig();
  if (!ownerEmail) {
    return {
      ok: false,
      status: 503,
      error:
        'Single-user owner account is not configured on the server (STUDY_NOOK_OWNER_EMAIL missing).',
    };
  }

  const matchesEmail = cleaned === ownerEmail;
  const matchesUsername = Boolean(ownerUsername && cleaned === ownerUsername);

  if (!matchesEmail && !matchesUsername) {
    return {
      ok: false,
      status: 403,
      error: 'Access denied. Only the authorised Study Nook owner can sign in.',
    };
  }

  return { ok: true, email: ownerEmail };
}

export function isAuthorizedOwner(
  user: { id: string; email?: string | null } | null | undefined
): boolean {
  if (!user) return false;
  const { ownerEmail, ownerUserId } = getOwnerConfig();

  // Fail closed if no owner identity is configured on the server
  if (!ownerEmail && !ownerUserId) {
    return false;
  }

  if (ownerUserId && user.id !== ownerUserId) {
    return false;
  }

  if (ownerEmail) {
    const userEmail = (user.email ?? '').trim().toLowerCase();
    if (!userEmail || userEmail !== ownerEmail) {
      return false;
    }
  }

  return true;
}
