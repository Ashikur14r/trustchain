import crypto from 'node:crypto';
import { hmacSign, hmacVerify, randomHex } from './crypto';

export const GOOGLE_OAUTH_COOKIE_NAME = 'tc_google_oauth';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export interface GoogleOAuthStatePayload {
  state: string;
  codeVerifier: string;
  exp: number;
}

export interface GoogleUserProfile {
  googleId: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

export function createPkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');
  return { codeVerifier, codeChallenge };
}

export function createGoogleOAuthState(): {
  payload: GoogleOAuthStatePayload;
  cookieValue: string;
  codeChallenge: string;
} {
  const state = randomHex(24);
  const { codeVerifier, codeChallenge } = createPkcePair();
  const payload: GoogleOAuthStatePayload = {
    state,
    codeVerifier,
    exp: Date.now() + OAUTH_STATE_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = hmacSign(`google-oauth:${encoded}`);
  return {
    payload,
    cookieValue: `${encoded}.${sig}`,
    codeChallenge,
  };
}

export function verifyGoogleOAuthState(
  cookieValue: string | undefined,
  returnedState: string | null
): GoogleOAuthStatePayload | null {
  if (!cookieValue || !returnedState) return null;
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  if (!hmacVerify(`google-oauth:${encoded}`, sig)) {
    return null;
  }

  let parsed: GoogleOAuthStatePayload;
  try {
    parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as GoogleOAuthStatePayload;
  } catch {
    return null;
  }

  if (
    !parsed.state ||
    !parsed.codeVerifier ||
    !Number.isFinite(parsed.exp) ||
    parsed.exp <= Date.now()
  ) {
    return null;
  }

  const expectedBuf = Buffer.from(parsed.state, 'utf8');
  const actualBuf = Buffer.from(returnedState, 'utf8');
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return null;
  }

  return parsed;
}

export function buildGoogleAuthorizationUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', params.clientId);
  url.searchParams.set('redirect_uri', params.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', params.state);
  url.searchParams.set('code_challenge', params.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('prompt', 'select_account');
  return url.toString();
}

export async function exchangeGoogleCodeForTokens(params: {
  code: string;
  codeVerifier: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<{ accessToken: string }> {
  const body = new URLSearchParams({
    code: params.code,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    redirect_uri: params.redirectUri,
    grant_type: 'authorization_code',
    code_verifier: params.codeVerifier,
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`Google token exchange failed with status ${res.status}`);
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('Google token response missing access_token');
  }

  return { accessToken: data.access_token };
}

export async function fetchGoogleUserProfile(
  accessToken: string
): Promise<GoogleUserProfile> {
  const res = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Google userinfo request failed with status ${res.status}`);
  }

  const data = (await res.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };

  if (!data.sub || !data.email) {
    throw new Error('Google profile response missing required fields');
  }

  return {
    googleId: data.sub,
    email: data.email.trim().toLowerCase(),
    emailVerified: Boolean(data.email_verified),
    name: (data.name || data.email.split('@')[0] || 'TrustChain User').trim(),
  };
}
