import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSession, setPendingTwoFactorCookie } from '@/lib/auth';
import { extractRequestContext } from '@/lib/audit';
import { getGoogleOAuthConfig } from '@/lib/env';
import {
  exchangeGoogleCodeForTokens,
  fetchGoogleUserProfile,
  GOOGLE_OAUTH_COOKIE_NAME,
  verifyGoogleOAuthState,
} from '@/lib/google-oauth';
import { findOrCreateGoogleUser } from '@/services/auth.service';

function getRequestOrigin(request: Request): string {
  const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const forwardedProto = request.headers.get('x-forwarded-proto');
  if (forwardedHost) {
    const proto = forwardedProto || (forwardedHost.startsWith('localhost') ? 'http' : 'https');
    return `${proto}://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}

export async function GET(request: Request) {
  const origin = getRequestOrigin(request);
  const config = getGoogleOAuthConfig(origin);
  const cookieStore = await cookies();
  const stateCookie = cookieStore.get(GOOGLE_OAUTH_COOKIE_NAME)?.value;
  cookieStore.delete(GOOGLE_OAUTH_COOKIE_NAME);

  if (!config) {
    return NextResponse.redirect(new URL('/login?error=google_not_configured', origin));
  }

  const url = new URL(request.url);
  const oauthError = url.searchParams.get('error');
  if (oauthError) {
    return NextResponse.redirect(new URL('/login?error=google_cancelled', origin));
  }

  const code = url.searchParams.get('code');
  const returnedState = url.searchParams.get('state');
  const verifiedState = verifyGoogleOAuthState(stateCookie, returnedState);

  if (!code || !verifiedState) {
    return NextResponse.redirect(new URL('/login?error=google_invalid_state', origin));
  }

  try {
    const { accessToken } = await exchangeGoogleCodeForTokens({
      code,
      codeVerifier: verifiedState.codeVerifier,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      redirectUri: config.redirectUri,
    });

    const profile = await fetchGoogleUserProfile(accessToken);
    const context = extractRequestContext(request);

    const user = await findOrCreateGoogleUser({
      googleId: profile.googleId,
      email: profile.email,
      name: profile.name,
      emailVerified: profile.emailVerified,
      context,
    });

    if (user.twoFactorEnabled) {
      await setPendingTwoFactorCookie(user.id);
      return NextResponse.redirect(new URL('/login?twoFactor=1', origin));
    }

    await createSession(user.id, context);
    return NextResponse.redirect(new URL('/dashboard', origin));
  } catch (error) {
    console.error('[TrustChain] Google OAuth callback error:', error);
    return NextResponse.redirect(new URL('/login?error=google_failed', origin));
  }
}
