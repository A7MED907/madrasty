import { NextRequest, NextResponse } from 'next/server';
import { getLiveSchoolConfig, computeSchoolGateState } from '@/lib/school-hours';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. ALWAYS ALLOW: Admin routes, Auth, Static assets, and Next.js internals
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/api/admin') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/icons') ||
    pathname === '/favicon.ico' ||
    pathname === '/icon.svg' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml'
  ) {
    return NextResponse.next();
  }

  // 2. Allow device sync so client credentials can be initialized
  if (pathname.startsWith('/api/device')) {
    return NextResponse.next();
  }

  // 3. Compute live school gate status in Africa/Cairo timezone
  const config = await getLiveSchoolConfig();
  const gate = computeSchoolGateState(config);

  // 4. When School is OPEN
  if (gate.isOpen) {
    // If student manually visits /closed while school is open, redirect to home
    if (pathname === '/closed') {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  // 5. When School is CLOSED:
  // If attempting to post or mutate data via API, return 403 Forbidden
  if (pathname.startsWith('/api/posts')) {
    return NextResponse.json(
      {
        error: 'school_closed',
        message: 'اللوحة المدرسية مغلقة حالياً خارج مواعيد الدوام الرسمي.',
        gate: {
          state: gate.state,
          openTime: gate.openTime,
          nextOpenTimestampMs: gate.nextOpenTimestampMs,
        },
      },
      { status: 403 }
    );
  }

  // If already at /closed, allow it to render
  if (pathname === '/closed') {
    return NextResponse.next();
  }

  // Rewrite all other student pages to the full-screen closed gate page
  const closedUrl = new URL('/closed', request.url);
  closedUrl.searchParams.set('state', gate.state);
  closedUrl.searchParams.set('open', gate.openTime);
  closedUrl.searchParams.set('target', gate.nextOpenTimestampMs.toString());

  return NextResponse.rewrite(closedUrl);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     */
    '/((?!_next/static|_next/image).*)',
  ],
};
