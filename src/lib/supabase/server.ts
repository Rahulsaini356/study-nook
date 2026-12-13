import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import {
  getSupabaseEnv,
  isSupabaseConfigured,
  PERSISTENT_SUPABASE_COOKIE_OPTIONS,
} from './config';

export async function createSupabaseServerClient() {
  if (!isSupabaseConfigured()) return null;
  const { url, anonKey } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookieOptions: PERSISTENT_SUPABASE_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, {
              ...PERSISTENT_SUPABASE_COOKIE_OPTIONS,
              ...options,
              maxAge:
                options?.maxAge === 0
                  ? 0
                  : PERSISTENT_SUPABASE_COOKIE_OPTIONS.maxAge,
            })
          );
        } catch {
          // Server Component read-only cookie context; safe to ignore when called from RSC.
        }
      },
    },
  });
}
