import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    if (pathname.startsWith('/api/') ||
        pathname.includes('/_next/') ||
        pathname.includes('/favicon.ico')) {
        return NextResponse.next();
    }

    const isAuthPage = pathname.startsWith('/auth/');
    
    const sessionCookie = request.cookies.get('sessionid')?.value;
    const isLoggedIn = !!sessionCookie;
    
    const isLogoutPage = pathname === '/auth/logout' || pathname === '/auth/logout/';
    if (isAuthPage && isLoggedIn && !isLogoutPage) {
        return NextResponse.redirect(new URL('/', request.url));
    }

    const protectedRoutes = [
        '/trips',
        '/profile'
    ];
    
    const isProtectedRoute = protectedRoutes.some(route => 
        pathname === route || pathname.startsWith(`${route}/`)
    );
    
    if (isProtectedRoute && !isLoggedIn) {
        return NextResponse.redirect(new URL('/auth/login', request.url));
    }
    
    return NextResponse.next();
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico).*)',
    ],
};