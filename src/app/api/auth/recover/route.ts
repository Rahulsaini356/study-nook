import type { NextRequest } from 'next/server';
import {
  isLocalTrialAuthEnabled,
  isOwnerConfigured,
  resolveAuthorizedLoginEmail,
} from '@/lib/auth';
import { jsonResponse } from '@/lib/http';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      if (isLocalTrialAuthEnabled()) {
        return jsonResponse(
          {
            error:
              'Email password recovery is available once Supabase Auth is connected. In Local Trial mode, password settings live in .env.local.',
          },
          400
        );
      }
      return jsonResponse(
        {
          error:
            'Supabase authentication and owner account must be configured before requesting password recovery.',
        },
        503
      );
    }

    if (!isOwnerConfigured()) {
      return jsonResponse(
        {
          error:
            'Supabase authentication and owner account must be configured before requesting password recovery.',
        },
        503
      );
    }

    const body = (await request.json().catch(() => null)) as {
      identifier?: string;
    } | null;

    const identifier = body?.identifier ?? '';
    if (!identifier.trim()) {
      return jsonResponse(
        { error: 'Please enter your owner username or email.' },
        400
      );
    }

    const resolved = resolveAuthorizedLoginEmail(identifier);
    if (resolved.ok) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const origin = request.nextUrl.origin;
        const { error } = await supabase.auth.resetPasswordForEmail(resolved.email, {
          redirectTo: `${origin}/auth/callback?next=/reset-password`,
        });
        if (error) {
          return jsonResponse({ error: error.message }, 400);
        }
      }
    }

    // Return neutral response so unauthorized probes cannot enumerate owner email
    return jsonResponse({
      ok: true,
      message:
        'If that matches the authorised owner account, a password recovery email has been sent.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Password recovery failed.';
    return jsonResponse({ error: message }, 500);
  }
}
