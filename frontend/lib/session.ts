import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { ROLES, type Role } from '@curiosia/contracts';
import { cognito, isCognitoConfigured, isDemoMode, isStaticDemo } from './config';
import { COOKIE } from './cookies';
import { homeFor } from './roles';
import { DEMO_USERS } from './demo';

export interface Session {
  id: string;
  username: string;
  name: string;
  email?: string;
  roles: Role[];
  /** Sent to the backend as a bearer token. Absent in demo mode. */
  accessToken?: string;
  demo: boolean;
}

const accessVerifier = isCognitoConfigured
  ? CognitoJwtVerifier.create({ userPoolId: cognito.userPoolId, clientId: cognito.clientId, tokenUse: 'access' })
  : null;
const idVerifier = isCognitoConfigured
  ? CognitoJwtVerifier.create({ userPoolId: cognito.userPoolId, clientId: cognito.clientId, tokenUse: 'id' })
  : null;

function toRoles(groups: unknown): Role[] {
  if (!Array.isArray(groups)) return [];
  return groups.filter((g): g is Role => (ROLES as readonly string[]).includes(g));
}

/** Current user, verified on every request (signature, issuer, client, expiry). */
export const getSession = cache(async (): Promise<Session | null> => {
  // The static demo has no cookies and no visitor session (see requireRole).
  if (isStaticDemo) return null;
  const jar = await cookies();

  if (isDemoMode) {
    const role = jar.get(COOKIE.demo)?.value as Role | undefined;
    const user = role ? DEMO_USERS[role] : undefined;
    return user ? { ...user, demo: true } : null;
  }

  const accessToken = jar.get(COOKIE.access)?.value;
  const idToken = jar.get(COOKIE.id)?.value;
  if (!accessVerifier || !idVerifier || !accessToken || !idToken) return null;

  try {
    const [access, id] = await Promise.all([accessVerifier.verify(accessToken), idVerifier.verify(idToken)]);
    if (access.sub !== id.sub) return null;
    const username = String(access.username ?? id['cognito:username'] ?? '');
    return {
      id: access.sub,
      username,
      name: String(id.name ?? id.given_name ?? username),
      email: typeof id.email === 'string' ? id.email : undefined,
      roles: toRoles(access['cognito:groups']),
      accessToken,
      demo: false,
    };
  } catch {
    return null;
  }
});

/** Guards a portal layout: no session goes to the sign-in page, a wrong role goes to the user's own portal. */
export async function requireRole(role: Role, loginPath: string): Promise<Session> {
  // Static demo: each portal is rendered at build time as its demo user.
  if (isStaticDemo) return { ...DEMO_USERS[role], demo: true };
  const session = await getSession();
  if (!session) redirect(loginPath);
  if (!session.roles.includes(role)) redirect(homeFor(session.roles) ?? '/login?error=no-role');
  return session;
}
