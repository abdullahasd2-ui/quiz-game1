import { createHash, createHmac, createPublicKey, randomBytes, timingSafeEqual, verify as cryptoVerify } from 'node:crypto';
import cookie from '@fastify/cookie';
import type { FastifyInstance, FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import { and, eq, lt } from 'drizzle-orm';
import { db } from '../db/client';
import { playerDeviceLinks, playerIdentities, playerSessions, playerUsers } from '../db/schema';
import { env } from '../env';

/**
 * Player sign-in (Google, plus guest play which needs no account at all).
 *
 * This is deliberately separate from the admin login (`auth/plugin.ts`): a player session never
 * grants admin access, and the admin cookie is never read here. Adding a provider means adding
 * one entry to PROVIDERS below; the flow, session and tables are shared.
 *
 * Flow: authorization code + PKCE (S256) + state + nonce. The pending flow lives in a short,
 * HMAC-signed httpOnly cookie, so it works across restarts/instances. The Google id_token is
 * verified against Google's JWKS (signature, issuer, audience, expiry, nonce).
 * Sessions are opaque random tokens; only their SHA-256 hash is stored.
 */

export type ProviderId = 'google';
export type PlayerProfile = { providerUserId: string; displayName: string; email: string | null; avatarUrl: string | null };
export type PlayerUser = { id: number; displayName: string; email: string | null; avatarUrl: string | null };

type ProviderConfig = {
  id: ProviderId;
  label: string;
  clientId?: string;
  clientSecret?: string;
  redirectUri?: string;
  authorizeUrl: string;
  tokenUrl: string;
  scope: string;
  /** Extra authorize parameters (e.g. Google account chooser). */
  authorizeParams?: Record<string, string>;
  /** OIDC providers: where the signing keys live and which issuers are accepted. */
  jwksUrl?: string;
  issuers?: (iss: string) => boolean;
};

export type PlayerAuthOptions = {
  origin: string;
  secret: string;
  secureCookies: boolean;
  providers: ProviderConfig[];
  fetchImpl?: typeof fetch;
  store?: PlayerStore;
};

export interface PlayerStore {
  findIdentity(provider: ProviderId, providerUserId: string): Promise<{ userId: number } | null>;
  createUserWithIdentity(provider: ProviderId, profile: PlayerProfile): Promise<PlayerUser>;
  addIdentity(userId: number, provider: ProviderId, profile: PlayerProfile): Promise<void>;
  touchIdentity(provider: ProviderId, profile: PlayerProfile): Promise<void>;
  getUser(userId: number): Promise<PlayerUser | null>;
  listProviders(userId: number): Promise<ProviderId[]>;
  createSession(tokenHash: string, userId: number, expiresAt: Date): Promise<void>;
  findSession(tokenHash: string): Promise<{ userId: number; expiresAt: Date } | null>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteUser(userId: number): Promise<void>;
  linkDevice(deviceId: string, userId: number): Promise<void>;
}

export const PLAYER_COOKIE = 'player_session';
const PENDING_COOKIE = 'player_oauth';
export const PLAYER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

const b64url = (b: Buffer) => b.toString('base64url');
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

/** Only same-site paths may be redirect targets after login (no open redirect). */
export function sanitizeNext(next: unknown): string {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  try {
    const u = new URL(next, 'https://placeholder.invalid');
    return u.pathname + u.search;
  } catch {
    return '/';
  }
}

type Pending = { provider: ProviderId; state: string; verifier: string; nonce: string; next: string; linkUserId: number | null; exp: number };

function signPending(p: Pending, secret: string): string {
  const body = b64url(Buffer.from(JSON.stringify(p)));
  const sig = b64url(createHmac('sha256', secret).update(body).digest());
  return `${body}.${sig}`;
}

function readPending(raw: string | undefined, secret: string): Pending | null {
  if (!raw) return null;
  const [body, sig] = raw.split('.');
  if (!body || !sig) return null;
  const expected = b64url(createHmac('sha256', secret).update(body).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString()) as Pending;
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}

type Jwk = { kid?: string; kty: string; n?: string; e?: string; x?: string; y?: string; crv?: string };
const jwksCache = new Map<string, { keys: Jwk[]; exp: number }>();

async function fetchJwks(url: string, f: typeof fetch): Promise<Jwk[]> {
  const hit = jwksCache.get(url);
  if (hit && hit.exp > Date.now()) return hit.keys;
  const res = await f(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`jwks ${res.status}`);
  const keys = ((await res.json()) as { keys?: Jwk[] }).keys ?? [];
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') ?? '')?.[1] ?? 3600);
  jwksCache.set(url, { keys, exp: Date.now() + Math.min(maxAge, 86_400) * 1000 });
  return keys;
}

/** Verify an OIDC id_token: RS256/ES256 signature via JWKS, issuer, audience, expiry and nonce. */
export async function verifyIdToken(
  token: string,
  opts: { jwksUrl: string; audience: string; nonce: string; issuers: (iss: string) => boolean; fetchImpl?: typeof fetch },
): Promise<Record<string, unknown>> {
  const [head, body, sig] = token.split('.');
  if (!head || !body || !sig) throw new Error('bad id_token');
  const header = JSON.parse(Buffer.from(head, 'base64url').toString()) as { alg?: string; kid?: string };
  const claims = JSON.parse(Buffer.from(body, 'base64url').toString()) as Record<string, unknown>;
  if (!opts.issuers(String(claims.iss ?? ''))) throw new Error('bad issuer');
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(opts.audience)) throw new Error('bad audience');
  if (typeof claims.exp !== 'number' || claims.exp * 1000 < Date.now()) throw new Error('id_token expired');
  if (claims.nonce !== opts.nonce) throw new Error('bad nonce');
  const keys = await fetchJwks(opts.jwksUrl, opts.fetchImpl ?? fetch);
  const jwk = keys.find((k) => k.kid === header.kid) ?? keys[0];
  if (!jwk) throw new Error('no signing key');
  const key = createPublicKey({ key: jwk as never, format: 'jwk' });
  const data = Buffer.from(`${head}.${body}`);
  const signature = Buffer.from(sig, 'base64url');
  const ok =
    header.alg === 'RS256'
      ? cryptoVerify('RSA-SHA256', data, key, signature)
      : header.alg === 'ES256'
        ? cryptoVerify('SHA256', data, { key, dsaEncoding: 'ieee-p1363' }, signature)
        : false;
  if (!ok) throw new Error('bad id_token signature');
  return claims;
}

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

export function profileFromClaims(provider: ProviderId, claims: Record<string, unknown>): PlayerProfile {
  const sub = str(claims.sub) ?? str(claims.oid);
  if (!sub) throw new Error('no subject');
  const email = str(claims.email);
  return {
    providerUserId: sub,
    displayName: (str(claims.name) ?? email?.split('@')[0] ?? 'لاعب').slice(0, 60),
    email: email?.slice(0, 200) ?? null,
    avatarUrl: str(claims.picture)?.slice(0, 500) ?? null,
  };
}

const drizzleStore: PlayerStore = {
  async findIdentity(provider, providerUserId) {
    const [row] = await db
      .select({ userId: playerIdentities.userId })
      .from(playerIdentities)
      .where(and(eq(playerIdentities.provider, provider), eq(playerIdentities.providerUserId, providerUserId)));
    return row ?? null;
  },
  async createUserWithIdentity(provider, profile) {
    return db.transaction(async (tx) => {
      const [user] = await tx
        .insert(playerUsers)
        .values({ displayName: profile.displayName, email: profile.email, avatarUrl: profile.avatarUrl, lastLoginAt: new Date() })
        .returning();
      if (!user) throw new Error('create player failed');
      await tx.insert(playerIdentities).values({ provider, providerUserId: profile.providerUserId, userId: user.id, email: profile.email, displayName: profile.displayName, avatarUrl: profile.avatarUrl, lastLoginAt: new Date() });
      return { id: user.id, displayName: user.displayName, email: user.email, avatarUrl: user.avatarUrl };
    });
  },
  async addIdentity(userId, provider, profile) {
    await db.insert(playerIdentities).values({ provider, providerUserId: profile.providerUserId, userId, email: profile.email, displayName: profile.displayName, avatarUrl: profile.avatarUrl, lastLoginAt: new Date() });
  },
  async touchIdentity(provider, profile) {
    await db
      .update(playerIdentities)
      .set({ email: profile.email, displayName: profile.displayName, avatarUrl: profile.avatarUrl, lastLoginAt: new Date() })
      .where(and(eq(playerIdentities.provider, provider), eq(playerIdentities.providerUserId, profile.providerUserId)));
  },
  async getUser(userId) {
    const [user] = await db.select().from(playerUsers).where(eq(playerUsers.id, userId));
    return user ? { id: user.id, displayName: user.displayName, email: user.email, avatarUrl: user.avatarUrl } : null;
  },
  async listProviders(userId) {
    const rows = await db.select({ provider: playerIdentities.provider }).from(playerIdentities).where(eq(playerIdentities.userId, userId));
    return rows.map((r) => r.provider as ProviderId);
  },
  async createSession(tokenHash, userId, expiresAt) {
    await db.insert(playerSessions).values({ tokenHash, userId, expiresAt });
    // Opportunistic cleanup of expired sessions.
    await db.delete(playerSessions).where(lt(playerSessions.expiresAt, new Date())).catch(() => {});
  },
  async findSession(tokenHash) {
    const [row] = await db.select().from(playerSessions).where(eq(playerSessions.tokenHash, tokenHash));
    return row ? { userId: row.userId, expiresAt: row.expiresAt } : null;
  },
  async deleteSession(tokenHash) {
    await db.delete(playerSessions).where(eq(playerSessions.tokenHash, tokenHash));
  },
  async deleteUser(userId) {
    await db.delete(playerUsers).where(eq(playerUsers.id, userId));
  },
  async linkDevice(deviceId, userId) {
    await db
      .insert(playerDeviceLinks)
      .values({ deviceId, userId })
      .onConflictDoUpdate({ target: playerDeviceLinks.deviceId, set: { userId, updatedAt: new Date() } });
  },
};

/** Provider definitions from environment variables; a provider without credentials stays disabled. */
export function providersFromEnv(origin: string): ProviderConfig[] {
  return [
    {
      id: 'google',
      label: 'Google',
      clientId: env.GOOGLE_CLIENT_ID || undefined,
      clientSecret: env.GOOGLE_CLIENT_SECRET || undefined,
      redirectUri: env.GOOGLE_REDIRECT_URI || `${origin}/api/auth/google/callback`,
      authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      scope: 'openid email profile',
      authorizeParams: { prompt: 'select_account' },
      jwksUrl: 'https://www.googleapis.com/oauth2/v3/certs',
      issuers: (iss) => iss === 'https://accounts.google.com' || iss === 'accounts.google.com',
    },
  ];
}

export const playerAuthRoutes: FastifyPluginAsync<PlayerAuthOptions> = async (app, opts) => {
  const f = opts.fetchImpl ?? fetch;
  const store = opts.store ?? drizzleStore;
  const byId = new Map(opts.providers.map((p) => [p.id, p]));
  const enabled = (p: ProviderConfig) => Boolean(p.clientId && p.clientSecret);
  // The admin auth plugin already registers @fastify/cookie in the real app.
  if (!app.hasRequestDecorator('cookies')) await app.register(cookie);

  const cookieOpts = { httpOnly: true, sameSite: 'lax' as const, secure: opts.secureCookies, path: '/' };

  async function currentUser(req: FastifyRequest): Promise<PlayerUser | null> {
    const token = req.cookies[PLAYER_COOKIE];
    if (!token) return null;
    const session = await store.findSession(sha256(token));
    if (!session || session.expiresAt.getTime() < Date.now()) return null;
    return store.getUser(session.userId);
  }

  const publicUser = async (user: PlayerUser) => ({ ...user, providers: await store.listProviders(user.id) });

  app.get('/api/auth/providers', async () => ({
    providers: opts.providers.map((p) => ({ id: p.id, label: p.label, enabled: enabled(p) })),
  }));

  app.get('/api/auth/me', async (req) => {
    const user = await currentUser(req);
    return { user: user ? await publicUser(user) : null, providers: opts.providers.map((p) => ({ id: p.id, label: p.label, enabled: enabled(p) })) };
  });

  app.get<{ Params: { provider: string }; Querystring: { next?: string; link?: string } }>(
    '/api/auth/:provider/login',
    { config: { rateLimit: { max: 20, timeWindow: '15 minutes' } } },
    async (req, reply) => {
      const p = byId.get(req.params.provider as ProviderId);
      if (!p) return reply.code(404).send({ error: 'مزوّد غير معروف' });
      if (!enabled(p)) return reply.redirect(`/?auth_error=${encodeURIComponent(`تسجيل الدخول بـ${p.label} غير مفعّل بعد`)}`);
      const linkUser = req.query.link === '1' ? await currentUser(req) : null;
      const pending: Pending = {
        provider: p.id,
        state: b64url(randomBytes(24)),
        verifier: b64url(randomBytes(32)),
        nonce: b64url(randomBytes(24)),
        next: sanitizeNext(req.query.next),
        linkUserId: linkUser?.id ?? null,
        exp: Date.now() + 10 * 60_000,
      };
      reply.setCookie(PENDING_COOKIE, signPending(pending, opts.secret), { ...cookieOpts, path: '/api/auth', maxAge: 600 });
      const url = new URL(p.authorizeUrl);
      url.search = new URLSearchParams({
        response_type: 'code',
        client_id: p.clientId!,
        redirect_uri: p.redirectUri!,
        scope: p.scope,
        state: pending.state,
        nonce: pending.nonce,
        code_challenge: b64url(createHash('sha256').update(pending.verifier).digest()),
        code_challenge_method: 'S256',
        ...p.authorizeParams,
      }).toString();
      return reply.redirect(url.toString());
    },
  );

  app.get<{ Params: { provider: string }; Querystring: { code?: string; state?: string; error?: string } }>(
    '/api/auth/:provider/callback',
    { config: { rateLimit: { max: 20, timeWindow: '15 minutes' } } },
    async (req, reply) => {
      const p = byId.get(req.params.provider as ProviderId);
      const pending = readPending(req.cookies[PENDING_COOKIE], opts.secret);
      reply.clearCookie(PENDING_COOKIE, { path: '/api/auth' });
      const next = pending?.next ?? '/';
      const fail = (why: string) => reply.redirect(`${next}${next.includes('?') ? '&' : '?'}auth_error=${encodeURIComponent(why)}`);
      if (!p || !enabled(p)) return fail('تسجيل الدخول غير مفعّل');
      if (req.query.error) return fail('أُلغي تسجيل الدخول');
      if (!req.query.code || !pending || pending.provider !== p.id || pending.state !== req.query.state) return fail('انتهت جلسة تسجيل الدخول، جرّب مرة ثانية');
      try {
        const tokenRes = await f(p.tokenUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
          body: new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: p.clientId!,
            client_secret: p.clientSecret!,
            redirect_uri: p.redirectUri!,
            code_verifier: pending.verifier,
            code: req.query.code,
          }),
          signal: AbortSignal.timeout(10_000),
        });
        if (!tokenRes.ok) throw new Error(`token ${tokenRes.status}`);
        const tokens = (await tokenRes.json()) as { access_token?: string; id_token?: string };

        if (!tokens.id_token || !p.jwksUrl || !p.issuers) throw new Error('no id_token');
        const claims = await verifyIdToken(tokens.id_token, { jwksUrl: p.jwksUrl, audience: p.clientId!, nonce: pending.nonce, issuers: p.issuers, fetchImpl: f });
        const profile = profileFromClaims(p.id, claims);

        const existing = await store.findIdentity(p.id, profile.providerUserId);
        let user: PlayerUser;
        if (pending.linkUserId) {
          if (existing && existing.userId !== pending.linkUserId) return fail(`حساب ${p.label} هذا مربوط بحساب لاعب ثاني`);
          if (!existing) await store.addIdentity(pending.linkUserId, p.id, profile);
          else await store.touchIdentity(p.id, profile);
          user = (await store.getUser(pending.linkUserId))!;
        } else if (existing) {
          await store.touchIdentity(p.id, profile);
          user = (await store.getUser(existing.userId))!;
        } else {
          user = await store.createUserWithIdentity(p.id, profile);
        }

        const token = b64url(randomBytes(32));
        await store.createSession(sha256(token), user.id, new Date(Date.now() + PLAYER_SESSION_TTL_SECONDS * 1000));
        reply.setCookie(PLAYER_COOKIE, token, { ...cookieOpts, maxAge: PLAYER_SESSION_TTL_SECONDS });
        return reply.redirect(`${next}${next.includes('?') ? '&' : '?'}auth=ok`);
      } catch (err) {
        app.log.warn({ err, provider: p.id }, 'player login failed');
        return fail('تعذّر تسجيل الدخول، جرّب مرة ثانية');
      }
    },
  );

  // State-changing calls require a custom header, so a cross-site form cannot trigger them (CSRF).
  const csrfOk = (req: FastifyRequest) => req.headers['x-requested-with'] === 'fetch';

  app.post('/api/auth/logout', async (req, reply) => {
    if (!csrfOk(req)) return reply.code(403).send({ error: 'Forbidden' });
    const token = req.cookies[PLAYER_COOKIE];
    if (token) await store.deleteSession(sha256(token));
    reply.clearCookie(PLAYER_COOKIE, { path: '/' });
    return { ok: true };
  });

  app.delete('/api/auth/me', async (req, reply) => {
    if (!csrfOk(req)) return reply.code(403).send({ error: 'Forbidden' });
    const user = await currentUser(req);
    if (!user) return reply.code(401).send({ error: 'غير مسجّل' });
    await store.deleteUser(user.id);
    reply.clearCookie(PLAYER_COOKIE, { path: '/' });
    return { ok: true };
  });

  /** Tie this browser/app device to the signed-in player, so the default name follows the account. */
  app.post<{ Body: { deviceId?: string } }>('/api/auth/device', async (req, reply) => {
    if (!csrfOk(req)) return reply.code(403).send({ error: 'Forbidden' });
    const user = await currentUser(req);
    if (!user) return reply.code(401).send({ error: 'غير مسجّل' });
    const deviceId = req.body?.deviceId;
    if (!deviceId || !/^[A-Za-z0-9_-]{8,64}$/.test(deviceId)) return reply.code(400).send({ error: 'معرّف جهاز غير صالح' });
    await store.linkDevice(deviceId, user.id);
    return { ok: true };
  });
};

export async function registerPlayerAuth(app: FastifyInstance) {
  const origin = env.PUBLIC_ORIGIN ?? 'https://jawabbadel.com';
  await app.register(playerAuthRoutes, {
    origin,
    secret: env.JWT_SECRET,
    secureCookies: env.NODE_ENV === 'production',
    providers: providersFromEnv(origin),
  });
}

/** Resolve a player from a raw Cookie header (Socket.IO handshake). Never reads the admin cookie. */
export async function playerUserFromCookieHeader(header: string | undefined): Promise<PlayerUser | null> {
  if (!header) return null;
  const pair = header.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${PLAYER_COOKIE}=`));
  if (!pair) return null;
  const token = decodeURIComponent(pair.slice(PLAYER_COOKIE.length + 1));
  const session = await drizzleStore.findSession(sha256(token));
  if (!session || session.expiresAt.getTime() < Date.now()) return null;
  return drizzleStore.getUser(session.userId);
}
