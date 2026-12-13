import type { NextRequest } from 'next/server';
import {
  isAuthorizedOwner,
  isLocalTrialAuthEnabled,
  isOwnerConfigured,
  LOCAL_SESSION_COOKIE_NAME,
  verifyLocalSessionToken,
} from '@/lib/auth';
import { jsonResponse } from '@/lib/http';
import { mutateLocalDatabase } from '@/lib/local-store';
import { ValidationError } from '@/lib/mutations';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { mutateSupabaseDatabase } from '@/lib/supabase-store';
import type { StudyAction } from '@/types/actions';
import type { StorageMeta } from '@/types/study-nook';

export async function POST(request: NextRequest) {
  try {
    const supabaseConfigured = isSupabaseConfigured();
    const localTrialConfigured = isLocalTrialAuthEnabled();
    const ownerConfigured = isOwnerConfigured();

    if (!supabaseConfigured && localTrialConfigured) {
      const token = request.cookies.get(LOCAL_SESSION_COOKIE_NAME)?.value;
      const session = verifyLocalSessionToken(token);
      if (!session) {
        return jsonResponse(
          { error: 'Please sign in as the Study Nook owner to save changes.' },
          401
        );
      }

      const action = (await request.json().catch(() => null)) as StudyAction | null;
      if (!action || typeof action.type !== 'string') {
        return jsonResponse({ error: 'Invalid action payload.' }, 400);
      }

      const db = await mutateLocalDatabase(action);
      const meta: StorageMeta = {
        mode: 'local-trial',
        supabaseConfigured: false,
        localTrialConfigured: true,
        ownerConfigured: true,
        userEmail: session.email,
        userId: session.sub,
      };
      return jsonResponse({ db, meta });
    }

    if (!supabaseConfigured || !ownerConfigured) {
      return jsonResponse(
        {
          error:
            'Single-user authentication requires Supabase and STUDY_NOOK_OWNER_EMAIL in .env.local.',
        },
        401
      );
    }

    const action = (await request.json().catch(() => null)) as StudyAction | null;
    if (!action || typeof action.type !== 'string') {
      return jsonResponse({ error: 'Invalid action payload.' }, 400);
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return jsonResponse({ error: 'Unable to initialize authentication.' }, 500);
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return jsonResponse(
        { error: 'Please sign in as the Study Nook owner to save changes.' },
        401
      );
    }

    if (!isAuthorizedOwner(user)) {
      await supabase.auth.signOut();
      return jsonResponse(
        { error: 'Access denied. Only the authorised Study Nook owner can modify records.' },
        403
      );
    }

    const db = await mutateSupabaseDatabase(supabase, user.id, action);
    const meta: StorageMeta = {
      mode: 'supabase',
      supabaseConfigured: true,
      localTrialConfigured: false,
      ownerConfigured: true,
      userEmail: user.email ?? null,
      userId: user.id,
    };
    return jsonResponse({ db, meta });
  } catch (err) {
    if (err instanceof ValidationError) {
      return jsonResponse({ error: err.message }, 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to save change.';
    return jsonResponse({ error: message }, 500);
  }
}
