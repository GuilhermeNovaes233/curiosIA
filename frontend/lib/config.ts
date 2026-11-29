// Server-side configuration. Never import this file from a client component:
// it reads environment variables that are not exposed to the browser.

const userPoolId = process.env.COGNITO_USER_POOL_ID ?? '';
const clientId = process.env.COGNITO_CLIENT_ID ?? '';

export const cognito = {
  userPoolId,
  clientId,
  // The region is the prefix of the user pool id (sa-east-1_XXXX).
  region: process.env.AWS_REGION || userPoolId.split('_')[0] || 'sa-east-1',
};

export const isCognitoConfigured = Boolean(userPoolId && clientId);

/**
 * Static demo: the site exported as plain files for GitHub Pages (STATIC_DEMO=true,
 * see scripts/build-static-demo.mjs). No server, no login: every portal renders
 * the demo data and forms answer that nothing is saved.
 */
export const isStaticDemo = process.env.STATIC_DEMO === 'true';

/**
 * Demo mode: only in `next dev` and only while Cognito is not configured.
 * A production build (`next start`, Docker) never enables it, so a missing
 * Cognito configuration in production locks every portal instead of opening it.
 */
export const isDemoMode = isStaticDemo || (!isCognitoConfigured && process.env.NODE_ENV !== 'production');

/** Where the backend lives. In AWS the ALB routes /api/* on the app's own domain. */
export const apiUrl = (process.env.API_URL || process.env.APP_URL || 'http://localhost:3001').replace(/\/$/, '');

/** Where course packages are served. In dev, /dev-courses serves the repository's courses/ folder. */
export const coursesUrl = (process.env.COURSES_URL || (process.env.NODE_ENV !== 'production' ? '/dev-courses' : '')).replace(
  /\/$/,
  '',
);

/** Host shown to people, e.g. on the "how your child signs in" card. */
export const appHost = (() => {
  try {
    return new URL(process.env.APP_URL || 'http://localhost:3000').host;
  } catch {
    return 'localhost:3000';
  }
})();
