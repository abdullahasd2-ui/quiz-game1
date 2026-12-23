import { mkdir } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { db, sqlClient } from './db/client';
import { admins } from './db/schema';

let app: FastifyInstance;
let cookie: string;

const validQuestion = (categoryId: number, extra: Record<string, unknown> = {}) => ({
  categoryId,
  text: 'ما هي عاصمة أستراليا؟',
  options: ['سيدني', 'ملبورن', 'كانبيرا', 'بريسبان'],
  correctIndex: 2,
  points: 100,
  ...extra,
});

async function createCategory(slug = 'geo') {
  const res = await app.inject({ method: 'POST', url: '/api/admin/categories', headers: { cookie }, payload: { slug, name: 'جغرافيا', icon: '🗺️' } });
  expect(res.statusCode).toBe(201);
  return res.json().id as number;
}

beforeAll(async () => {
  await mkdir('./.test-uploads', { recursive: true });
  app = await buildApp();
  await db.insert(admins).values({ email: 'admin@test.dev', passwordHash: await bcrypt.hash('correct-horse', 4) });
  const res = await app.inject({ method: 'POST', url: '/api/admin/login', payload: { email: 'ADMIN@test.dev', password: 'correct-horse' } });
  expect(res.statusCode).toBe(200);
  const setCookie = res.headers['set-cookie'];
  cookie = String(Array.isArray(setCookie) ? setCookie[0] : setCookie).split(';')[0]!;
});

beforeEach(async () => {
  await sqlClient`truncate questions, categories restart identity cascade`;
});

afterAll(async () => {
  await app.close();
  await sqlClient.end();
});

describe('auth', () => {
  it('rejects admin routes without a session', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/admin/questions' });
    expect(res.statusCode).toBe(401);
  });
  it('rejects a wrong password', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/admin/login', payload: { email: 'admin@test.dev', password: 'nope' } });
    expect(res.statusCode).toBe(401);
  });
  it('returns the current admin', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/admin/me', headers: { cookie } });
    expect(res.json()).toMatchObject({ email: 'admin@test.dev' });
  });
});

describe('questions', () => {
  it('creates, lists, filters and searches', async () => {
    const geo = await createCategory();
    await app.inject({ method: 'POST', url: '/api/admin/questions', headers: { cookie }, payload: validQuestion(geo) });
    await app.inject({ method: 'POST', url: '/api/admin/questions', headers: { cookie }, payload: validQuestion(geo, { text: 'أطول نهر؟', points: 200, active: false }) });

    const all = await app.inject({ method: 'GET', url: '/api/admin/questions', headers: { cookie } });
    expect(all.json().total).toBe(2);
    const active = await app.inject({ method: 'GET', url: '/api/admin/questions?active=true', headers: { cookie } });
    expect(active.json().items.map((q: { points: number }) => q.points)).toEqual([100]);
    const search = await app.inject({ method: 'GET', url: `/api/admin/questions?search=${encodeURIComponent('نهر')}`, headers: { cookie } });
    expect(search.json().total).toBe(1);
  });

  it('validates input', async () => {
    const geo = await createCategory();
    const bad = await app.inject({
      method: 'POST', url: '/api/admin/questions', headers: { cookie },
      payload: validQuestion(geo, { options: ['a', 'a', 'b', 'c'], points: 150, correctIndex: 4 }),
    });
    expect(bad.statusCode).toBe(400);
    const paths = bad.json().issues.map((i: { path: string }) => i.path);
    expect(paths).toEqual(expect.arrayContaining(['points', 'correctIndex']));

    const noImage = await app.inject({ method: 'POST', url: '/api/admin/questions', headers: { cookie }, payload: validQuestion(geo, { type: 'image' }) });
    expect(noImage.statusCode).toBe(400);
  });

  it('refuses to activate a legacy canvas-drawn question until it has a real image', async () => {
    const brands = await createCategory('brands');
    const legacy = validQuestion(brands, { type: 'image', imageUrl: 'legacy-draw:brand_lv', active: false });
    const created = (await app.inject({ method: 'POST', url: '/api/admin/questions', headers: { cookie }, payload: legacy })).json();
    const activate = await app.inject({ method: 'PATCH', url: `/api/admin/questions/${created.id}`, headers: { cookie }, payload: { active: true } });
    expect(activate.statusCode).toBe(400);
    const fixed = await app.inject({ method: 'PATCH', url: `/api/admin/questions/${created.id}`, headers: { cookie }, payload: { active: true, imageUrl: '/uploads/lv.png' } });
    expect(fixed.json()).toMatchObject({ active: true, imageUrl: '/uploads/lv.png' });
  });

  it('patches by merging onto the stored question and re-validating', async () => {
    const geo = await createCategory();
    const created = (await app.inject({ method: 'POST', url: '/api/admin/questions', headers: { cookie }, payload: validQuestion(geo) })).json();
    const ok = await app.inject({ method: 'PATCH', url: `/api/admin/questions/${created.id}`, headers: { cookie }, payload: { correctIndex: 1 } });
    expect(ok.json()).toMatchObject({ correctIndex: 1, text: created.text });
    const bad = await app.inject({ method: 'PATCH', url: `/api/admin/questions/${created.id}`, headers: { cookie }, payload: { type: 'zoom' } });
    expect(bad.statusCode).toBe(400);
  });

  it('imports all-or-nothing', async () => {
    await createCategory('geo');
    const good = { categorySlug: 'geo', text: 'س', options: ['1', '2', '3', '4'], correctIndex: 0, points: 300 };
    const bad = await app.inject({ method: 'POST', url: '/api/admin/questions/import', headers: { cookie }, payload: { questions: [good, { ...good, categorySlug: 'nope' }] } });
    expect(bad.statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: '/api/admin/questions', headers: { cookie } })).json().total).toBe(0);

    const ok = await app.inject({ method: 'POST', url: '/api/admin/questions/import', headers: { cookie }, payload: { questions: [good, good] } });
    expect(ok.json()).toEqual({ inserted: 2, skipped: 0 });
  });
});

describe('question bank', () => {
  const proposal = (extra: Record<string, unknown> = {}) => ({
    categorySlug: 'geo', text: 'ما هي عاصمة أستراليا؟', options: ['سيدني', 'ملبورن', 'كانبيرا', 'بريسبان'], correctIndex: 2, points: 100, reference: 'https://example.org', ...extra,
  });
  const list = (query: string) => app.inject({ method: 'GET', url: `/api/admin/questions?${query}`, headers: { cookie } }).then((r) => r.json());
  const propose = (questions: unknown[]) =>
    app.inject({ method: 'POST', url: '/api/admin/questions/import', headers: { cookie }, payload: { questions, status: 'pending', source: 'codex' } });

  it('keeps proposals out of the question list and the game until approved', async () => {
    const geo = await createCategory();
    for (const points of [100, 200, 300, 400]) {
      await app.inject({ method: 'POST', url: '/api/admin/questions', headers: { cookie }, payload: validQuestion(geo, { points, text: `سؤال ${points}` }) });
    }
    const res = await propose([proposal({ points: 500 })]);
    expect(res.json()).toEqual({ inserted: 1, skipped: 0 });

    expect((await list('')).total).toBe(4);
    const pending = await list('status=pending');
    expect(pending.items[0]).toMatchObject({ status: 'pending', source: 'codex', reference: 'https://example.org', points: 500 });
    expect((await app.inject({ method: 'GET', url: '/api/categories' })).json()[0].playable).toBe(false);

    const review = await app.inject({ method: 'POST', url: '/api/admin/questions/review', headers: { cookie }, payload: { ids: [pending.items[0].id], status: 'approved' } });
    expect(review.json()).toEqual({ updated: 1 });
    expect((await list('status=pending')).total).toBe(0);
    expect((await app.inject({ method: 'GET', url: '/api/categories' })).json()[0].playable).toBe(true);
  });

  it('skips proposals whose text already exists in the category, ignoring diacritics and punctuation', async () => {
    await createCategory('geo');
    await createCategory('history');
    expect((await propose([proposal()])).json()).toEqual({ inserted: 1, skipped: 0 });
    const [first] = (await list('status=pending')).items;
    await app.inject({ method: 'POST', url: '/api/admin/questions/review', headers: { cookie }, payload: { ids: [first.id], status: 'rejected' } });

    const again = await propose([
      proposal({ text: 'ما هِيَ عاصمةُ  أستراليا ؟' }),
      proposal({ text: 'ما هي عاصمة أستراليا', categorySlug: 'history' }),
      proposal({ text: 'ما عاصمة كندا؟' }),
      proposal({ text: 'ما عاصمة كندا' }),
    ]);
    expect(again.json()).toEqual({ inserted: 2, skipped: 2 });
    expect((await list('status=rejected')).total).toBe(1);
  });

  it('filters proposals by points and rejects an invalid review', async () => {
    await createCategory('geo');
    await propose([proposal(), proposal({ text: 'ما عاصمة كندا؟', points: 300 })]);
    expect((await list('status=pending&points=300')).items.map((q: { text: string }) => q.text)).toEqual(['ما عاصمة كندا؟']);
    const bad = await app.inject({ method: 'POST', url: '/api/admin/questions/review', headers: { cookie }, payload: { ids: [], status: 'approved' } });
    expect(bad.statusCode).toBe(400);
  });
});

describe('categories', () => {
  it('refuses duplicate slugs and deleting a category with questions', async () => {
    const geo = await createCategory();
    const dup = await app.inject({ method: 'POST', url: '/api/admin/categories', headers: { cookie }, payload: { slug: 'geo', name: 'x', icon: 'x' } });
    expect(dup.statusCode).toBe(409);
    await app.inject({ method: 'POST', url: '/api/admin/questions', headers: { cookie }, payload: validQuestion(geo) });
    const del = await app.inject({ method: 'DELETE', url: `/api/admin/categories/${geo}`, headers: { cookie } });
    expect(del.statusCode).toBe(409);
  });

  it('public list marks a category playable only when every points level has an active question', async () => {
    const geo = await createCategory();
    for (const points of [100, 200, 300, 400]) {
      await app.inject({ method: 'POST', url: '/api/admin/questions', headers: { cookie }, payload: validQuestion(geo, { points }) });
    }
    const before = await app.inject({ method: 'GET', url: '/api/categories' });
    expect(before.json()[0]).toMatchObject({ slug: 'geo', playable: false });
    await app.inject({ method: 'POST', url: '/api/admin/questions', headers: { cookie }, payload: validQuestion(geo, { points: 500 }) });
    const after = await app.inject({ method: 'GET', url: '/api/categories' });
    expect(after.json()[0]).toMatchObject({ slug: 'geo', playable: true });
    expect(after.json()[0]).not.toHaveProperty('levels');
  });
});

describe('upload', () => {
  const multipart = (mime: string, body: Buffer) => {
    const boundary = '----test';
    const payload = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="x"\r\nContent-Type: ${mime}\r\n\r\n`),
      body,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);
    return { headers: { cookie, 'content-type': `multipart/form-data; boundary=${boundary}` }, payload };
  };

  it('stores an image and serves it back', async () => {
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    const res = await app.inject({ method: 'POST', url: '/api/admin/upload', ...multipart('image/png', png) });
    expect(res.statusCode).toBe(201);
    const served = await app.inject({ method: 'GET', url: res.json().url });
    expect(served.statusCode).toBe(200);
  });

  it('rejects non-images', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/admin/upload', ...multipart('text/html', Buffer.from('<script>')) });
    expect(res.statusCode).toBe(415);
  });
});

describe('admin accounts', () => {
  const login = async (email: string, password: string) => {
    const res = await app.inject({ method: 'POST', url: '/api/admin/login', payload: { email, password } });
    if (res.statusCode !== 200) return null;
    const setCookie = res.headers['set-cookie'];
    return String(Array.isArray(setCookie) ? setCookie[0] : setCookie).split(';')[0]!;
  };

  it('adds, lists, resets and removes admins', async () => {
    const short = await app.inject({ method: 'POST', url: '/api/admin/admins', headers: { cookie }, payload: { email: 'two@test.dev', password: 'short' } });
    expect(short.statusCode).toBe(400);
    const created = await app.inject({ method: 'POST', url: '/api/admin/admins', headers: { cookie }, payload: { email: 'Two@Test.dev', password: 'second-password' } });
    expect(created.statusCode).toBe(201);
    const two = created.json();
    expect(two).toMatchObject({ email: 'two@test.dev', lastLoginAt: null });
    expect(created.json()).not.toHaveProperty('passwordHash');
    const dup = await app.inject({ method: 'POST', url: '/api/admin/admins', headers: { cookie }, payload: { email: 'two@test.dev', password: 'second-password' } });
    expect(dup.statusCode).toBe(409);

    const twoCookie = await login('two@test.dev', 'second-password');
    expect(twoCookie).not.toBeNull();
    const list = (await app.inject({ method: 'GET', url: '/api/admin/admins', headers: { cookie } })).json();
    expect(list.find((a: { id: number }) => a.id === two.id).lastLoginAt).not.toBeNull();

    await app.inject({ method: 'PUT', url: `/api/admin/admins/${two.id}/password`, headers: { cookie }, payload: { password: 'reset-password-1' } });
    expect(await login('two@test.dev', 'second-password')).toBeNull();
    expect(await login('two@test.dev', 'reset-password-1')).not.toBeNull();

    const self = await app.inject({ method: 'DELETE', url: `/api/admin/admins/${two.id}`, headers: { cookie: twoCookie! } });
    expect(self.statusCode).toBe(400);
    const removed = await app.inject({ method: 'DELETE', url: `/api/admin/admins/${two.id}`, headers: { cookie } });
    expect(removed.statusCode).toBe(204);
    // The removed admin's still-valid token stops working immediately.
    const after = await app.inject({ method: 'GET', url: '/api/admin/me', headers: { cookie: twoCookie! } });
    expect(after.statusCode).toBe(401);
  });

  it('changes your own password only with the current one', async () => {
    await app.inject({ method: 'POST', url: '/api/admin/admins', headers: { cookie }, payload: { email: 'three@test.dev', password: 'third-password' } });
    const threeCookie = (await login('three@test.dev', 'third-password'))!;
    const wrong = await app.inject({ method: 'POST', url: '/api/admin/me/password', headers: { cookie: threeCookie }, payload: { currentPassword: 'nope', password: 'brand-new-password' } });
    expect(wrong.statusCode).toBe(400);
    const ok = await app.inject({ method: 'POST', url: '/api/admin/me/password', headers: { cookie: threeCookie }, payload: { currentPassword: 'third-password', password: 'brand-new-password' } });
    expect(ok.statusCode).toBe(200);
    expect(await login('three@test.dev', 'brand-new-password')).not.toBeNull();
  });
});

describe('usage stats', () => {
  it('summarises visits and games', async () => {
    await sqlClient`truncate daily_visits, games restart identity`;
    const geo = await createCategory('geo');
    await sqlClient`
      insert into daily_visits (day, device_id, platform, visits) values
        ((now() at time zone 'Asia/Riyadh')::date, 'device-a', 'ios', 3),
        ((now() at time zone 'Asia/Riyadh')::date, 'device-b', 'web', 1),
        ((now() at time zone 'Asia/Riyadh')::date - 3, 'device-a', 'ios', 2),
        ((now() at time zone 'Asia/Riyadh')::date - 60, 'device-old', 'android', 1)`;
    await sqlClient`
      insert into games (code, mode, variant, category_ids, started_at, finished_at) values
        ('AAAAAA', 'mobile', 'swap', ${JSON.stringify([geo])}::jsonb, now() - interval '20 minutes', now() - interval '10 minutes'),
        ('BBBBBB', 'tv', 'flip', ${JSON.stringify([geo])}::jsonb, now() - interval '5 minutes', null),
        ('CCCCCC', 'mobile', 'swap', null, null, null)`;

    const res = await app.inject({ method: 'GET', url: '/api/admin/stats/usage?days=7', headers: { cookie } });
    expect(res.statusCode).toBe(200);
    const usage = res.json();
    expect(usage.totals).toEqual({ visitors: 2, visits: 6, newVisitors: 2, gamesCreated: 3, gamesStarted: 2, gamesFinished: 1, medianGameMinutes: 10 });
    expect(usage.today).toEqual({ visitors: 2, visits: 4, games: 3 });
    expect(usage.byDay).toHaveLength(7);
    expect(usage.byDay.at(-1)).toMatchObject({ visitors: 2, visits: 4, games: 3, finished: 1 });
    expect(usage.platforms).toEqual([{ platform: 'web', visitors: 1, allTime: 1 }, { platform: 'ios', visitors: 1, allTime: 1 }, { platform: 'android', visitors: 0, allTime: 1 }]);
    expect(usage.topCategories).toEqual([{ categoryId: geo, name: 'جغرافيا', games: 2 }]);

    const live = await app.inject({ method: 'GET', url: '/api/admin/stats/live', headers: { cookie } });
    expect(live.json()).toMatchObject({ connections: 0, devicesOnline: 0, playersInRooms: 0, rooms: [] });
  });
});

describe('kick stats', () => {
  it('records stream sessions as they progress and sums them for the admin page', async () => {
    await sqlClient`truncate kick_streams, kick_links restart identity`;
    const { createStreamRecorder } = await import('./kick/streamStats');
    const { newStream, chatMessage, toBoard } = await import('@quiz/shared');
    const errors: unknown[] = [];
    const record = createStreamRecorder((e) => errors.push(e));

    let st: import('@quiz/shared').StreamState = { ...newStream('Abdullah', 0), session: 'sess-1', twitchChannel: 'mytwitch' };
    await record(st);
    st = chatMessage(chatMessage(chatMessage(st, 'Ali', 'دخول'), 'Sara', 'دخول', 0, 'twitch'), 'Sara', 'دخول', 0, 'twitch'); // Sara joins from Twitch (twice: counted once)
    await record(st);
    st = toBoard({ ...st, totalCells: 10, variant: 'flip' as const });
    await record({ ...st, used: ['1:100', '1:200'] });
    await record({ ...st, used: ['1:100', '1:200', '1:300'], phase: 'over' });
    await record(chatMessage({ ...newStream('Tester', 0), session: 'sess-2', test: true }, 'Bot', 'دخول')); // test mode: counted as a participant, not as a stream
    await sqlClient`insert into kick_links (kick_user_id, channel) values (7, 'Abdullah'), (7, 'abdullah'), (9, 'Other')`;
    expect(errors).toEqual([]);

    const res = await app.inject({ method: 'GET', url: '/api/admin/stats/kick?days=7', headers: { cookie } });
    expect(res.statusCode).toBe(200);
    const k = res.json();
    expect(k.totals).toEqual({ links: 3, channels: 2, streams: 2, realStreams: 1, gamesStarted: 1, finished: 1, joins: 2, testJoins: 1, maxPlayers: 1, rounds: 3 });
    expect(k.twitch).toMatchObject({ streams: 1, joins: 1, maxPlayers: 1, topChannels: [{ channel: 'mytwitch', streams: 1, joins: 1 }], recent: [{ channel: 'mytwitch', kickChannel: 'Abdullah', players: 1 }] });
    expect(k.variants).toEqual([{ variant: 'flip', streams: 1 }]);
    expect(k.topChannels[0]).toMatchObject({ channel: 'Abdullah', streams: 1, joins: 1 });
    expect(k.recent).toHaveLength(2);
    expect(k.recent.find((r: { channel: string }) => r.channel === 'Abdullah')).toMatchObject({ players: 2, twitchPlayers: 1 });
    expect(k.live).toEqual([]);
    expect(k.byDay.at(-1)).toMatchObject({ streams: 1, joins: 2, twitchJoins: 1, links: 3 });

    const anon = await app.inject({ method: 'GET', url: '/api/admin/stats/kick' });
    expect(anon.statusCode).toBe(401);
  });
});

describe('team packs', () => {
  it('a code that is not a pack is refused', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/kick/pack/MANA-T3P2' })).statusCode).toBe(404);
  });
});

describe('«عدّها» lists', () => {
  // Builds the whole question bank the first time: give a slow CI machine room.
  it('has 1000+ questions and deals one from the chosen categories, skipping played ones', { timeout: 20_000 }, async () => {
    const cats = (await app.inject({ method: 'GET', url: '/api/kick/lists/categories' })).json() as { id: string; count: number }[];
    expect(cats.reduce((n, c) => n + c.count, 0)).toBeGreaterThanOrEqual(1000);
    const first = await app.inject({ method: 'POST', url: '/api/kick/lists/next', payload: { cats: ['football'], exclude: [] } });
    expect(first.statusCode).toBe(200);
    const q = first.json() as { id: string; cat: string; answers: string[] };
    expect(q.cat).toBe('football');
    expect(q.answers.length).toBeGreaterThanOrEqual(3);
    const { listBank } = await import('./kick/lists/bank');
    const all = listBank().filter((x) => x.cat === 'football').map((x) => x.id);
    const none = await app.inject({ method: 'POST', url: '/api/kick/lists/next', payload: { cats: ['football'], exclude: all } });
    expect(none.statusCode).toBe(404);
    // Only easy and medium questions, nothing about Iran (the game is for Saudi, Gulf and Arab players).
    const hard = await app.inject({ method: 'POST', url: '/api/kick/lists/next', payload: { cats: ['geo'], levels: ['hard'], exclude: [] } });
    expect(hard.statusCode).toBe(404);
    const medium = await app.inject({ method: 'POST', url: '/api/kick/lists/next', payload: { cats: ['geo'], levels: ['medium'], exclude: [] } });
    expect((medium.json() as { level: string }).level).toBe('medium');
    expect(listBank().some((q) => q.level === 'hard' || /إيران|ايران|طهران/.test(q.text) || /-ir(-|$)/.test(q.id))).toBe(false);
    // «حروف»: counts per letter, and a question for the letter asked.
    const letters = (await app.inject({ method: 'POST', url: '/api/kick/lists/letters', payload: {} })).json() as { letter: string; count: number }[];
    expect(letters).toHaveLength(28);
    expect(letters.find((l) => l.letter === 'م')!.count).toBeGreaterThan(20);
    const mim = (await app.inject({ method: 'POST', url: '/api/kick/lists/next', payload: { cats: ['letters'], letter: 'م', exclude: [] } })).json() as { cat: string; letter: string };
    expect(mim).toMatchObject({ cat: 'letters', letter: 'م' });
  });
});

describe('kick chatroom lookup', () => {
  it('refuses a name that can not be a Kick channel (before asking Kick)', async () => {
    const res = await app.inject({ method: 'GET', url: `/api/kick/chatroom/${encodeURIComponent('اسم عربي')}` });
    expect(res.statusCode).toBe(400);
  });
});

describe('popular', () => {
  it('lists modes, categories and stream modes by use, without numbers', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/popular' });
    expect(res.statusCode).toBe(200);
    const body = res.json() as Record<string, unknown[]>;
    expect(Object.keys(body).sort()).toEqual(['categories', 'streamVariants', 'variants']);
    for (const v of Object.values(body)) expect(Array.isArray(v)).toBe(true);
  });
});

describe('tour («اكتشف طريقة اللعب»)', () => {
  it('refuses a bad cell, counts opens and finishes, and shows them in the admin usage stats', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/tour/question?category=1&points=250' })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url: '/api/tour/event', payload: { step: 'nope' } })).statusCode).toBe(400);
    for (const step of ['open', 'open', 'finish']) expect((await app.inject({ method: 'POST', url: '/api/tour/event', payload: { step } })).statusCode).toBe(200);
    const usage = (await app.inject({ method: 'GET', url: '/api/admin/stats/usage?days=7', headers: { cookie } })).json() as { tour: { open: number; finish: number; play: number } };
    expect(usage.tour.open).toBeGreaterThanOrEqual(2);
    expect(usage.tour.finish).toBeGreaterThanOrEqual(1);
  });
});

describe('question pictures', () => {
  it('only fetches pictures from the bank\'s known hosts', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/img?u=nope' })).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: `/api/img?u=${encodeURIComponent('https://evil.example/x.jpg')}` })).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: `/api/img?u=${encodeURIComponent('http://i.imgur.com/x.jpg')}` })).statusCode).toBe(400);
  });
});

describe('admin live score', () => {
  it('needs an admin, and a live room', async () => {
    const url = '/api/admin/stats/live/ABCDEF/score';
    expect((await app.inject({ method: 'POST', url, payload: { id: '0', delta: 100 } })).statusCode).toBe(401);
    const res = await app.inject({ method: 'POST', url, headers: { cookie }, payload: { id: '0', delta: 100 } });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'الغرفة غير موجودة!' });
  });
});

describe('admin Kick stream score', () => {
  it('needs an admin, a valid change, and a live stream', async () => {
    const url = '/api/admin/stats/kick/NOPE1234/score';
    expect((await app.inject({ method: 'POST', url, payload: { user: 'ali', delta: 100 } })).statusCode).toBe(401);
    expect((await app.inject({ method: 'POST', url, headers: { cookie }, payload: { user: 'ali' } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url, headers: { cookie }, payload: { user: 'ali', delta: 100, set: 5 } })).statusCode).toBe(400);
    const res = await app.inject({ method: 'POST', url, headers: { cookie }, payload: { user: 'ali', delta: 100 } });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'البث مو شغّال الحين' });
  });
});

describe('admin: «تحدي القنوات» stats', () => {
  it('records a challenge as it is played and lists it', async () => {
    const { createDuelRecorder } = await import('./kick/duelStats');
    const { newDuel, duelChat, DUEL_DEFAULTS } = await import('@quiz/shared');
    const record = createDuelRecorder((e) => {
      throw e;
    });
    let s = newDuel({ a: 'host_ch', b: '' }, { ...DUEL_DEFAULTS, mode: 'chain' }, 'duel-test-1', false, true);
    s = duelChat(s, 'a', 'fahad', 'أزرق', 0);
    s = duelChat(s, 'a', 'reem', 'أحمر', 0);
    await record(s);
    await record({ ...s, phase: 'over', winner: 'a', rounds: 4, captain: 'reem' });
    const res = await app.inject({ method: 'GET', url: '/api/admin/stats/kick?days=7', headers: { cookie } });
    const duels = res.json().duels;
    expect(duels.totals).toMatchObject({ duels: 1, real: 1, started: 1, finished: 1, single: 1, players: 2 });
    expect(duels.modes).toEqual([{ mode: 'chain', single: true, duels: 1 }]);
    expect(duels.recent[0]).toMatchObject({ channelA: 'host_ch', channelB: 'reem', winner: 'a', rounds: 4 });
  });
});
