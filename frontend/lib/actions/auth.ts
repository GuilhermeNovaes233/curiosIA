'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ROLES, type Role } from '@curiosia/contracts';
import { isCognitoConfigured, isDemoMode } from '../config';
import { COOKIE, REFRESH_MAX_AGE, cookieOptions, unverifiedPayload } from '../cookies';
import * as cognito from '../cognito';
import { ROLE_HOME, homeFor, safeNext } from '../roles';

export interface FormState {
  error?: string;
  step?: 'new-password' | 'confirm';
  username?: string;
  notice?: string;
}

const UNAVAILABLE = 'O login está indisponível no momento. Tente de novo mais tarde.';

async function storeTokens(tokens: cognito.Tokens) {
  const jar = await cookies();
  jar.set(COOKIE.access, tokens.accessToken, cookieOptions(tokens.expiresIn));
  jar.set(COOKIE.id, tokens.idToken, cookieOptions(tokens.expiresIn));
  if (tokens.refreshToken) jar.set(COOKIE.refresh, tokens.refreshToken, cookieOptions(REFRESH_MAX_AGE));
  jar.delete(COOKIE.challenge);
}

function destinationAfterSignIn(tokens: cognito.Tokens, next: string | null): string {
  const groups = unverifiedPayload(tokens.accessToken)['cognito:groups'];
  const roles = (Array.isArray(groups) ? groups : []).filter((g): g is Role => (ROLES as readonly string[]).includes(g));
  const home = homeFor(roles);
  if (!home) return '/login?error=no-role';
  return next ?? home;
}

export async function signInAction(_prev: FormState, form: FormData): Promise<FormState> {
  if (!isCognitoConfigured) return { error: UNAVAILABLE };
  const username = String(form.get('username') ?? '').trim();
  const password = String(form.get('password') ?? '');
  const next = safeNext(form.get('next'));
  if (!username || !password) return { error: 'Preencha o usuário e a senha.' };

  let destination: string;
  try {
    const result = await cognito.signIn(username, password);
    if (result.kind === 'new-password') {
      const jar = await cookies();
      jar.set(COOKIE.challenge, JSON.stringify({ username, session: result.session, next }), cookieOptions(180));
      return { step: 'new-password', username };
    }
    await storeTokens(result.tokens);
    destination = destinationAfterSignIn(result.tokens, next);
  } catch (error) {
    return { error: cognito.describeError(error), username };
  }
  redirect(destination);
}

export async function newPasswordAction(_prev: FormState, form: FormData): Promise<FormState> {
  if (!isCognitoConfigured) return { error: UNAVAILABLE };
  const password = String(form.get('password') ?? '');
  const confirm = String(form.get('confirm') ?? '');
  if (password !== confirm) return { step: 'new-password', error: 'As duas senhas precisam ser iguais.' };

  const jar = await cookies();
  let challenge: { username: string; session: string; next: string | null };
  try {
    challenge = JSON.parse(jar.get(COOKIE.challenge)?.value ?? '');
  } catch {
    return { error: 'O tempo para criar a senha acabou. Entre de novo com a senha provisória.' };
  }

  let destination: string;
  try {
    const result = await cognito.completeNewPassword(challenge.username, password, challenge.session);
    if (result.kind !== 'signed-in') return { error: UNAVAILABLE };
    await storeTokens(result.tokens);
    destination = destinationAfterSignIn(result.tokens, safeNext(challenge.next));
  } catch (error) {
    return { step: 'new-password', error: cognito.describeError(error) };
  }
  redirect(destination);
}

export async function forgotPasswordAction(_prev: FormState, form: FormData): Promise<FormState> {
  if (!isCognitoConfigured) return { error: UNAVAILABLE };
  const username = String(form.get('username') ?? '').trim();
  if (!username) return { error: 'Digite seu e-mail.' };

  if (form.get('step') === 'confirm') {
    const code = String(form.get('code') ?? '').trim();
    const password = String(form.get('password') ?? '');
    try {
      await cognito.confirmForgotPassword(username, code, password);
    } catch (error) {
      return { step: 'confirm', username, error: cognito.describeError(error) };
    }
    redirect('/login?reset=1');
  }

  try {
    await cognito.forgotPassword(username);
  } catch (error) {
    if (error instanceof cognito.CognitoError && /Limit|TooMany/.test(error.code)) {
      return { error: cognito.describeError(error) };
    }
    // Any other error gets the same answer, so the page does not reveal which emails have accounts.
  }
  return { step: 'confirm', username, notice: 'Se existir uma conta com esse e-mail, enviamos um código para ele.' };
}

export async function signOutAction() {
  const jar = await cookies();
  const refreshToken = jar.get(COOKIE.refresh)?.value;
  if (refreshToken && isCognitoConfigured) await cognito.revoke(refreshToken).catch(() => undefined);
  for (const name of Object.values(COOKIE)) jar.delete(name);
  redirect('/');
}

/** Demo sign-in, available only in `next dev` without Cognito (see lib/config.ts). */
export async function demoSignInAction(form: FormData) {
  if (!isDemoMode) redirect('/login');
  const role = String(form.get('role')) as Role;
  if (!(ROLES as readonly string[]).includes(role)) redirect('/login');
  const jar = await cookies();
  jar.set(COOKIE.demo, role, cookieOptions(8 * 60 * 60));
  redirect(safeNext(form.get('next')) ?? ROLE_HOME[role]);
}
