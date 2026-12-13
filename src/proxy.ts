import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isAuthorizedOwner, isOwnerConfigured } from '@/lib/auth';
import {
  getSupabaseEnv,
  isSupabaseConfigured,
  PERSISTENT_SUPABASE_COOKIE_OPTIONS,
} from '@/lib/supabase/config';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    return response;
  }

  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith('/api/auth/') || pathname.startsWith('/auth/')) {
    return response;
  }

  const { url, anonKey } = getSupabaseEnv();
  const supabase = createServerClient(url, anonKey, {
    cookieOptions: PERSISTENT_SUPABASE_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, {
            ...PERSISTENT_SUPABASE_COOKIE_OPTIONS,
            ...options,
            maxAge:
              options?.maxAge === 0
                ? 0
                : PERSISTENT_SUPABASE_COOKIE_OPTIONS.maxAge,
          })
        );
        if (headers) {
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value)
          );
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // If a non-owner somehow holds a Supabase session cookie, revoke it immediately
  if (user && (!isOwnerConfigured() || !isAuthorizedOwner(user))) {
    await supabase.auth.signOut();
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'Access denied. Only the authorised owner can access Study Nook.' },
        { status: 403 }
      );
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
