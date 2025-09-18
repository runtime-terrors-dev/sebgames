import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only protect admin dashboard routes
  if (pathname.startsWith('/adminisamazing/dashboard')) {
    const token = request.cookies.get('adminToken')?.value || 
                  request.headers.get('authorization')?.replace('Bearer ', '');

    if (!token) {
      return NextResponse.redirect(new URL('/adminisamazing', request.url));
    }

    try {
      // Simple JWT payload check (without signature verification for Edge Runtime)
      const payload = JSON.parse(atob(token.split('.')[1]));
      
      // Check if token is expired
      if (payload.exp && payload.exp < Date.now() / 1000) {
        return NextResponse.redirect(new URL('/adminisamazing', request.url));
      }
      
      // Check if role is admin
      if (payload.role !== 'admin') {
        return NextResponse.redirect(new URL('/adminisamazing', request.url));
      }
    } catch (error) {
      return NextResponse.redirect(new URL('/adminisamazing', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/adminisamazing/dashboard/:path*']
};
