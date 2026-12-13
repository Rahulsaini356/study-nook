import { NextResponse, type NextRequest } from 'next/server';
import { isAuthorizedOwner } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const nextRaw = searchParams.get('next') ?? '/';
  const safeNext = nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/';

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/?auth_error=unconfigured`);
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (error || !data.user) {
        return NextResponse.redirect(`${origin}/?auth_error=invalid_link`);
      }
      if (!isAuthorizedOwner(data.user)) {
        await supabase.auth.signOut();
        return NextResponse.redirect(`${origin}/?auth_error=unauthorized`);
      }
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/?auth_error=missing_code`);
}
