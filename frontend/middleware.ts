import { NextResponse, type NextRequest } from 'next/server';
import { isDemoMode, isCognitoConfigured } from './lib/config';
import { COOKIE, cookieOptions, tokenExpiresAt } from './lib/cookies';
import { refresh } from './lib/cognito';
import { loginPathFor } from './lib/roles';

/**
 * Runs before every portal page:
 * - no session: redirect to the right sign-in page, remembering where the user was going;
 * - access token about to expire: refresh it with the refresh token.
 * Token signatures and roles are verified again in each portal layout (lib/session.ts).
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const toLogin = () => {
    const url = new URL(loginPathFor(pathname), request.url);
    url.searchParams.set('next', pathname + search);
    const response = NextResponse.redirect(url);
    for (const name of [COOKIE.access, COOKIE.id]) response.cookies.delete(name);
    return response;
  };

  if (isDemoMode) {
    return request.cookies.has(COOKIE.demo) ? NextResponse.next() : toLogin();
  }
  if (!isCognitoConfigured) return toLogin();

  const access = request.cookies.get(COOKIE.access)?.value;
  const now = Math.floor(Date.now() / 1000);
  if (access && request.cookies.has(COOKIE.id) && tokenExpiresAt(access) - 60 > now) {
    return NextResponse.next();
  }

  const refreshToken = request.cookies.get(COOKIE.refresh)?.value;
  if (!refreshToken) return toLogin();

  try {
    const tokens = await refresh(refreshToken);
    // Forward the new tokens to this request's server components and store them in the browser.
    request.cookies.set(COOKIE.access, tokens.accessToken);
    request.cookies.set(COOKIE.id, tokens.idToken);
    const response = NextResponse.next({ request });
    response.cookies.set(COOKIE.access, tokens.accessToken, cookieOptions(tokens.expiresIn));
    response.cookies.set(COOKIE.id, tokens.idToken, cookieOptions(tokens.expiresIn));
    return response;
  } catch {
    const response = toLogin();
    response.cookies.delete(COOKIE.refresh);
    return response;
  }
}

export const config = {
  matcher: ['/student/:path*', '/guardian/:path*', '/teacher/:path*', '/admin/:path*'],
  runtime: 'nodejs',
};
