import { NextResponse, type NextRequest } from 'next/server';
import {
  createLocalSessionToken,
  getLocalSessionMaxAgeSeconds,
  isAuthorizedOwner,
  isHttpsRequest,
  isLocalTrialAuthEnabled,
  LOCAL_SESSION_COOKIE_NAME,
  resolveAuthorizedLoginEmail,
  verifyLocalTrialPassword,
} from '@/lib/auth';
import { jsonResponse } from '@/lib/http';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabaseConfigured = isSupabaseConfigured();
    const localTrialEnabled = isLocalTrialAuthEnabled();

    if (!supabaseConfigured && !localTrialEnabled) {
      return jsonResponse(
        {
          error:
            'Supabase authentication is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.',
        },
        503
      );
    }

    const body = (await request.json().catch(() => null)) as {
      identifier?: string;
      password?: string;
    } | null;

    const identifier = body?.identifier ?? '';
    const password = body?.password ?? '';

    if (!password) {
      return jsonResponse({ error: 'Password is required.' }, 400);
    }

    const resolved = resolveAuthorizedLoginEmail(identifier);
    if (!resolved.ok) {
      return jsonResponse({ error: resolved.error }, resolved.status);
    }

    if (!supabaseConfigured && localTrialEnabled) {
      if (!verifyLocalTrialPassword(password)) {
        return jsonResponse({ error: 'Invalid owner credentials.' }, 401);
      }

      const token = createLocalSessionToken(resolved.email);
      if (!token) {
        return jsonResponse(
          { error: 'Unable to issue local trial session cookie.' },
          500
        );
      }

      const response = NextResponse.json(
        {
          ok: true,
          mode: 'local-trial',
          userEmail: resolved.email,
          userId: 'local-owner',
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
      response.cookies.set(LOCAL_SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isHttpsRequest(request),
        path: '/',
        maxAge: getLocalSessionMaxAgeSeconds(),
      });
      return response;
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return jsonResponse({ error: 'Unable to initialize Supabase client.' }, 500);
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolved.email,
      password,
    });

    if (error || !data.user) {
      return jsonResponse(
        { error: error?.message || 'Invalid owner credentials.' },
        401
      );
    }

    if (!isAuthorizedOwner(data.user)) {
      await supabase.auth.signOut();
      return jsonResponse(
        { error: 'Access denied. Only the authorised Study Nook owner can sign in.' },
        403
      );
    }

    return jsonResponse({
      ok: true,
      mode: 'supabase',
      userEmail: data.user.email ?? null,
      userId: data.user.id,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Authentication failed.';
    return jsonResponse({ error: message }, 500);
  }
}
