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

  // School gate auto-close disabled for now; animations viewable only via direct links to /closed
  return NextResponse.next();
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
