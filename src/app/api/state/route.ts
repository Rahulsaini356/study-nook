import type { NextRequest } from 'next/server';
import {
  isAuthorizedOwner,
  isLocalTrialAuthEnabled,
  isOwnerConfigured,
  LOCAL_SESSION_COOKIE_NAME,
  verifyLocalSessionToken,
} from '@/lib/auth';
import { jsonResponse } from '@/lib/http';
import { readLocalDatabase } from '@/lib/local-store';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { loadSupabaseDatabase } from '@/lib/supabase-store';
import type { StorageMeta } from '@/types/study-nook';

export async function GET(request: NextRequest) {
  try {
    const supabaseConfigured = isSupabaseConfigured();
    const localTrialConfigured = isLocalTrialAuthEnabled();
    const ownerConfigured = isOwnerConfigured();

    if (!supabaseConfigured && localTrialConfigured) {
      const token = request.cookies.get(LOCAL_SESSION_COOKIE_NAME)?.value;
      const session = verifyLocalSessionToken(token);
      if (!session) {
        const meta: StorageMeta = {
          mode: 'local-trial',
          supabaseConfigured: false,
          localTrialConfigured: true,
          ownerConfigured,
          userEmail: null,
          userId: null,
        };
        return jsonResponse({ error: 'Authentication required.', meta }, 401);
      }

      const db = await readLocalDatabase();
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
      const meta: StorageMeta = {
        mode: 'supabase',
        supabaseConfigured,
        localTrialConfigured,
        ownerConfigured,
        userEmail: null,
        userId: null,
      };
      return jsonResponse(
        {
          error:
            'Single-user authentication requires Supabase and STUDY_NOOK_OWNER_EMAIL in .env.local.',
          meta,
        },
        401
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return jsonResponse({ error: 'Unable to initialize authentication.' }, 500);
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const meta: StorageMeta = {
        mode: 'supabase',
        supabaseConfigured: true,
        localTrialConfigured: false,
        ownerConfigured: true,
        userEmail: null,
        userId: null,
      };
      return jsonResponse({ error: 'Authentication required.', meta }, 401);
    }

    if (!isAuthorizedOwner(user)) {
      await supabase.auth.signOut();
      const meta: StorageMeta = {
        mode: 'supabase',
        supabaseConfigured: true,
        localTrialConfigured: false,
        ownerConfigured: true,
        userEmail: null,
        userId: null,
        authError: 'Access denied. Only the authorised owner can access Study Nook.',
      };
      return jsonResponse(
        { error: 'Access denied. Only the authorised owner can access Study Nook.', meta },
        403
      );
    }

    const db = await loadSupabaseDatabase(supabase, user.id);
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
    const message = err instanceof Error ? err.message : 'Failed to load Study Nook state.';
    return jsonResponse({ error: message }, 500);
  }
}
