// Session cookies. All of them are httpOnly: page scripts never see the tokens.

export const COOKIE = {
  access: 'curiosia_access',
  id: 'curiosia_id',
  refresh: 'curiosia_refresh',
  challenge: 'curiosia_challenge',
  demo: 'curiosia_demo',
} as const;

const secure = process.env.NODE_ENV === 'production';

export function cookieOptions(maxAgeSeconds: number) {
  return { httpOnly: true, secure, sameSite: 'lax' as const, path: '/', maxAge: maxAgeSeconds };
}

/** Matches the Cognito client: refresh token valid for 30 days. */
export const REFRESH_MAX_AGE = 30 * 24 * 60 * 60;

/**
 * Reads a JWT payload WITHOUT verifying it. Only for non-security decisions
 * (when to refresh, where to redirect after sign-in); lib/session.ts verifies.
 */
export function unverifiedPayload(token: string): Record<string, unknown> {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8'));
  } catch {
    return {};
  }
}

export function tokenExpiresAt(token: string): number {
  const exp = unverifiedPayload(token).exp;
  return typeof exp === 'number' ? exp : 0;
}
