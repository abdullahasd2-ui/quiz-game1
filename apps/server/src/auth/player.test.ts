import { createSign, generateKeyPairSync } from 'node:crypto';
import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { playerAuthRoutes, sanitizeNext, type PlayerProfile, type PlayerStore, type PlayerUser } from './player';

const b64url = (s: string) => Buffer.from(s).toString('base64url');

function memoryStore() {
  const users = new Map<number, PlayerUser>();
  const identities = new Map<string, number>();
  const sessions = new Map<string, { userId: number; expiresAt: Date }>();
  const devices = new Map<string, number>();
  let nextId = 1;
  const store: PlayerStore = {
    async findIdentity(provider, id) {
      const userId = identities.get(`${provider}:${id}`);
      return userId ? { userId } : null;
    },
    async createUserWithIdentity(provider, profile: PlayerProfile) {
      const user = { id: nextId++, displayName: profile.displayName, email: profile.email, avatarUrl: profile.avatarUrl };
      users.set(user.id, user);
      identities.set(`${provider}:${profile.providerUserId}`, user.id);
      return user;
    },
    async addIdentity(userId, provider, profile) {
      identities.set(`${provider}:${profile.providerUserId}`, userId);
    },
    async touchIdentity() {},
    async getUser(id) {
      return users.get(id) ?? null;
    },
    async listProviders(userId) {
      return [...identities.entries()].filter(([, u]) => u === userId).map(([k]) => k.split(':')[0] as 'google');
    },
    async createSession(hash, userId, expiresAt) {
      sessions.set(hash, { userId, expiresAt });
    },
    async findSession(hash) {
      return sessions.get(hash) ?? null;
    },
    async deleteSession(hash) {
      sessions.delete(hash);
    },
    async deleteUser(userId) {
      users.delete(userId);
      for (const [k, u] of identities) if (u === userId) identities.delete(k);
      for (const [k, s] of sessions) if (s.userId === userId) sessions.delete(k);
    },
    async linkDevice(deviceId, userId) {
      devices.set(deviceId, userId);
    },
  };
  return { store, users, sessions, devices };
}

/** A fake Google: token endpoint returning a real RS256 id_token, plus its JWKS. */
function fakeGoogle(nonceRef: { nonce: string }) {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test-key', alg: 'RS256', use: 'sig' };
  const idToken = () => {
    const head = b64url(JSON.stringify({ alg: 'RS256', kid: 'test-key', typ: 'JWT' }));
    const body = b64url(
      JSON.stringify({
        iss: 'https://accounts.google.com',
        aud: 'client-id',
        sub: 'google-sub-1',
        exp: Math.floor(Date.now() / 1000) + 3600,
        nonce: nonceRef.nonce,
        name: 'سعد اللاعب',
        email: 'saad@example.com',
        picture: 'https://example.com/saad.png',
      }),
    );
    const sig = createSign('RSA-SHA256').update(`${head}.${body}`).sign(privateKey, 'base64url');
    return `${head}.${body}.${sig}`;
  };
  const fetchImpl = (async (url: string) => {
    if (String(url).includes('/certs')) return new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'cache-control': 'max-age=3600' } });
    return new Response(JSON.stringify({ access_token: 'at', id_token: idToken() }), { headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return fetchImpl;
}

async function buildApp(enabled = true) {
  const mem = memoryStore();
  const nonceRef = { nonce: '' };
  const app = Fastify();
  await app.register(cookie);
  await app.register(playerAuthRoutes, {
    origin: 'https://jawabbadel.com',
    secret: 'test-secret-test-secret-test-secret',
    secureCookies: true,
    store: mem.store,
    fetchImpl: fakeGoogle(nonceRef),
    providers: [
      {
        id: 'google',
        label: 'Google',
        clientId: enabled ? 'client-id' : undefined,
        clientSecret: enabled ? 'client-secret' : undefined,
        redirectUri: 'https://jawabbadel.com/api/auth/google/callback',
        authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: 'https://oauth2.googleapis.com/token',
        scope: 'openid email profile',
        jwksUrl: 'https://www.googleapis.com/oauth2/v3/certs',
        issuers: (iss) => iss === 'https://accounts.google.com',
      },
    ],
  });
  return { app, mem, nonceRef };
}

const cookieOf = (res: { headers: Record<string, unknown> }, name: string) => {
  const raw = res.headers['set-cookie'];
  const list = Array.isArray(raw) ? raw : [raw];
  const hit = list.find((c) => typeof c === 'string' && c.startsWith(`${name}=`)) as string | undefined;
  return hit?.split(';')[0];
};

describe('player google sign-in', () => {
  it('runs the full flow: PKCE redirect, verified id_token, session cookie, me, logout', async () => {
    const { app, mem, nonceRef } = await buildApp();
    const login = await app.inject({ method: 'GET', url: '/api/auth/google/login?next=/%3Fcode%3DABC123' });
    expect(login.statusCode).toBe(302);
    const authorize = new URL(login.headers.location as string);
    expect(authorize.searchParams.get('code_challenge_method')).toBe('S256');
    expect(authorize.searchParams.get('scope')).toBe('openid email profile');
    nonceRef.nonce = authorize.searchParams.get('nonce')!;
    const pending = cookieOf(login, 'player_oauth')!;
    expect(pending).toBeTruthy();

    const callback = await app.inject({
      method: 'GET',
      url: `/api/auth/google/callback?code=auth-code&state=${authorize.searchParams.get('state')}`,
      headers: { cookie: pending },
    });
    expect(callback.statusCode).toBe(302);
    expect(callback.headers.location).toContain('auth=ok');
    const session = cookieOf(callback, 'player_session')!;
    expect(session).toBeTruthy();
    expect(mem.users.size).toBe(1);

    const me = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie: session } });
    expect(me.json().user).toMatchObject({ displayName: 'سعد اللاعب', email: 'saad@example.com', providers: ['google'] });

    // Logout needs the CSRF header.
    const forged = await app.inject({ method: 'POST', url: '/api/auth/logout', headers: { cookie: session } });
    expect(forged.statusCode).toBe(403);
    const out = await app.inject({ method: 'POST', url: '/api/auth/logout', headers: { cookie: session, 'x-requested-with': 'fetch' } });
    expect(out.statusCode).toBe(200);
    const meAfter = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie: session } });
    expect(meAfter.json().user).toBeNull();
  });

  it('rejects a callback with a wrong state', async () => {
    const { app, mem } = await buildApp();
    const login = await app.inject({ method: 'GET', url: '/api/auth/google/login' });
    const pending = cookieOf(login, 'player_oauth')!;
    const callback = await app.inject({ method: 'GET', url: '/api/auth/google/callback?code=x&state=forged', headers: { cookie: pending } });
    expect(callback.headers.location).toContain('auth_error=');
    expect(mem.users.size).toBe(0);
  });

  it('reports Google disabled and refuses login when credentials are missing', async () => {
    const { app } = await buildApp(false);
    const providers = await app.inject({ method: 'GET', url: '/api/auth/providers' });
    expect(providers.json().providers).toEqual([{ id: 'google', label: 'Google', enabled: false }]);
    const login = await app.inject({ method: 'GET', url: '/api/auth/google/login' });
    expect(login.headers.location).toContain('auth_error=');
    const me = await app.inject({ method: 'GET', url: '/api/auth/me' });
    expect(me.json().user).toBeNull();
  });

  it('only allows same-site redirect targets', () => {
    expect(sanitizeNext('/?code=ABC123')).toBe('/?code=ABC123');
    expect(sanitizeNext('https://evil.example/')).toBe('/');
    expect(sanitizeNext('//evil.example/')).toBe('/');
    expect(sanitizeNext('/\\evil')).toBe('/');
    expect(sanitizeNext(undefined)).toBe('/');
  });
});
