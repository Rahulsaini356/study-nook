import { createBrowserClient } from '@supabase/ssr';
import {
  getSupabaseEnv,
  isSupabaseConfigured,
  PERSISTENT_SUPABASE_COOKIE_OPTIONS,
} from './config';

export function createSupabaseBrowserClient() {
  if (!isSupabaseConfigured()) return null;
  const { url, anonKey } = getSupabaseEnv();
  return createBrowserClient(url, anonKey, {
    cookieOptions: PERSISTENT_SUPABASE_COOKIE_OPTIONS,
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}
