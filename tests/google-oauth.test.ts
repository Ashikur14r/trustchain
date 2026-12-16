import { describe, expect, it } from 'vitest';
import {
  buildGoogleAuthorizationUrl,
  createGoogleOAuthState,
  verifyGoogleOAuthState,
} from '@/lib/google-oauth';
import { findOrCreateGoogleUser, registerUser } from '@/services/auth.service';

describe('Google OAuth PKCE, State Verification, and Account Linking', () => {
  it('signs and verifies OAuth state with PKCE and rejects tampering', () => {
    const { payload, cookieValue, codeChallenge } = createGoogleOAuthState();

    const authUrl = new URL(
      buildGoogleAuthorizationUrl({
        clientId: 'test-client-id',
        redirectUri: 'https://trustchain.test/api/auth/google/callback',
        state: payload.state,
        codeChallenge,
      })
    );
    expect(authUrl.origin).toBe('https://accounts.google.com');
    expect(authUrl.searchParams.get('code_challenge_method')).toBe('S256');
    expect(authUrl.searchParams.get('state')).toBe(payload.state);

    const verified = verifyGoogleOAuthState(cookieValue, payload.state);
    expect(verified).not.toBeNull();
    expect(verified?.codeVerifier).toBe(payload.codeVerifier);

    // Mismatched state or tampered signature must fail
    expect(verifyGoogleOAuthState(cookieValue, 'wrong-state')).toBeNull();
    expect(verifyGoogleOAuthState(`${cookieValue}x`, payload.state)).toBeNull();
  });

  it('creates new Google users, links existing email accounts, and rejects unverified emails', async () => {
    // Rejects unverified email
    await expect(
      findOrCreateGoogleUser({
        googleId: 'google-sub-unverified',
        email: 'unverified@example.com',
        name: 'Unverified User',
        emailVerified: false,
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Creates a brand-new user
    const created = await findOrCreateGoogleUser({
      googleId: 'google-sub-123',
      email: 'newgoogle@example.com',
      name: 'Google User',
      emailVerified: true,
    });
    expect(created.googleId).toBe('google-sub-123');
    expect(created.email).toBe('newgoogle@example.com');

    // Subsequent login finds the same user by googleId
    const repeat = await findOrCreateGoogleUser({
      googleId: 'google-sub-123',
      email: 'newgoogle@example.com',
      name: 'Google User',
      emailVerified: true,
    });
    expect(repeat.id).toBe(created.id);

    // Links to an existing email/password account
    const existing = await registerUser({
      name: 'Existing Member',
      email: 'existing@example.com',
      password: 'Password1234',
    });
    const linked = await findOrCreateGoogleUser({
      googleId: 'google-sub-999',
      email: 'EXISTING@example.com',
      name: 'Existing Member',
      emailVerified: true,
    });
    expect(linked.id).toBe(existing.id);
    expect(linked.googleId).toBe('google-sub-999');
  });
});
