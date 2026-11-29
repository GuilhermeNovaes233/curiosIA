// Minimal Cognito client over the public JSON API. These operations do not need
// AWS credentials: the app client has no secret, so no SDK is required.
import { cognito } from './config';

export interface Tokens {
  accessToken: string;
  idToken: string;
  refreshToken?: string;
  expiresIn: number;
}

export type SignInResult =
  | { kind: 'signed-in'; tokens: Tokens }
  | { kind: 'new-password'; session: string };

export class CognitoError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(operation: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(`https://cognito-idp.${cognito.region}.amazonaws.com/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': `AWSCognitoIdentityProviderService.${operation}`,
    },
    body: JSON.stringify({ ClientId: cognito.clientId, ...body }),
    cache: 'no-store',
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const code = String(data.__type ?? 'UnknownError').split('#').pop() ?? 'UnknownError';
    throw new CognitoError(code, String(data.message ?? 'Cognito request failed'));
  }
  return data as T;
}

interface AuthResponse {
  AuthenticationResult?: { AccessToken: string; IdToken: string; RefreshToken?: string; ExpiresIn: number };
  ChallengeName?: string;
  Session?: string;
}

function toResult(data: AuthResponse): SignInResult {
  if (data.AuthenticationResult) {
    const r = data.AuthenticationResult;
    return {
      kind: 'signed-in',
      tokens: { accessToken: r.AccessToken, idToken: r.IdToken, refreshToken: r.RefreshToken, expiresIn: r.ExpiresIn },
    };
  }
  if (data.ChallengeName === 'NEW_PASSWORD_REQUIRED' && data.Session) {
    return { kind: 'new-password', session: data.Session };
  }
  // MFA and other challenges are not enabled in the user pool.
  throw new CognitoError('UnsupportedChallenge', `Unsupported challenge: ${data.ChallengeName}`);
}

export async function signIn(username: string, password: string): Promise<SignInResult> {
  const data = await call<AuthResponse>('InitiateAuth', {
    AuthFlow: 'USER_PASSWORD_AUTH',
    AuthParameters: { USERNAME: username, PASSWORD: password },
  });
  return toResult(data);
}

export async function completeNewPassword(username: string, newPassword: string, session: string): Promise<SignInResult> {
  const data = await call<AuthResponse>('RespondToAuthChallenge', {
    ChallengeName: 'NEW_PASSWORD_REQUIRED',
    Session: session,
    ChallengeResponses: { USERNAME: username, NEW_PASSWORD: newPassword },
  });
  return toResult(data);
}

export async function refresh(refreshToken: string): Promise<Tokens> {
  const data = await call<AuthResponse>('InitiateAuth', {
    AuthFlow: 'REFRESH_TOKEN_AUTH',
    AuthParameters: { REFRESH_TOKEN: refreshToken },
  });
  const result = toResult(data);
  if (result.kind !== 'signed-in') throw new CognitoError('RefreshFailed', 'Refresh returned a challenge');
  return result.tokens;
}

export async function revoke(refreshToken: string): Promise<void> {
  await call('RevokeToken', { Token: refreshToken });
}

export async function forgotPassword(username: string): Promise<void> {
  await call('ForgotPassword', { Username: username });
}

export async function confirmForgotPassword(username: string, code: string, password: string): Promise<void> {
  await call('ConfirmForgotPassword', { Username: username, ConfirmationCode: code, Password: password });
}

/** Messages shown on the sign-in screens (Portuguese, user-facing). */
export function describeError(error: unknown): string {
  const code = error instanceof CognitoError ? error.code : '';
  switch (code) {
    case 'NotAuthorizedException':
    case 'UserNotFoundException':
      return 'Usuário ou senha incorretos.';
    case 'PasswordResetRequiredException':
      return 'Sua senha precisa ser trocada. Use "Esqueci minha senha".';
    case 'InvalidPasswordException':
      return 'A senha precisa ter pelo menos 8 caracteres, com letras minúsculas e números.';
    case 'CodeMismatchException':
      return 'Código incorreto. Confira o e-mail e digite de novo.';
    case 'ExpiredCodeException':
      return 'Esse código expirou. Peça um novo.';
    case 'TooManyRequestsException':
    case 'LimitExceededException':
    case 'TooManyFailedAttemptsException':
      return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.';
    default:
      return 'Não foi possível entrar agora. Tente de novo em instantes.';
  }
}
