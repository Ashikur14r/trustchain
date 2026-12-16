import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getGoogleOAuthConfig } from '@/lib/env';
import {
  buildGoogleAuthorizationUrl,
  createGoogleOAuthState,
  GOOGLE_OAUTH_COOKIE_NAME,
} from '@/lib/google-oauth';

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

  if (!config) {
    return NextResponse.redirect(new URL('/login?error=google_not_configured', origin));
  }

  const { payload, cookieValue, codeChallenge } = createGoogleOAuthState();
  const cookieStore = await cookies();
  cookieStore.set(GOOGLE_OAUTH_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });

  const authUrl = buildGoogleAuthorizationUrl({
    clientId: config.clientId,
    redirectUri: config.redirectUri,
    state: payload.state,
    codeChallenge,
  });

  return NextResponse.redirect(authUrl);
}
