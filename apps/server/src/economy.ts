import { createHash, randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { sql } from 'drizzle-orm';
import {
  COSMETIC_CATALOG, DAILY_CHALLENGES, EXTRA_GAME_PRICE, FREE_GAMES_PER_DAY, TRIPLE_UNLOCK_PRICE, WIN_POINTS,
  dailyRewardForStreak, previousSaudiDay, saudiDay, type EquippedCosmetics, type PublicCosmetics,
} from '@quiz/shared';
import { db } from './db/client';
import { playerUserFromCookieHeader, PLAYER_COOKIE, type PlayerUser } from './auth/player';
import { GameError } from './game/room';

export type EconomyIdentity = { deviceId: string; userId: number | null };
const identityKey = (i: EconomyIdentity) => (i.userId ? `user:${i.userId}` : `device:${i.deviceId}`);
const rows = <T>(q: ReturnType<typeof sql>) => db.execute(q) as unknown as Promise<T[]>;

type Wallet = { balance: number; extra_games: number; streak: number; last_daily_day: string | null; triple_unlocked: boolean; equipped: EquippedCosmetics };

async function ensureWallet(userId: number): Promise<Wallet> {
  const [w] = await rows<Wallet>(sql`
    insert into player_wallets (user_id) values (${userId})
    on conflict (user_id) do update set updated_at = now()
    returning balance, extra_games, streak, last_daily_day::text as last_daily_day, triple_unlocked, equipped`);
  return w!;
}

async function usageToday(key: string, day = saudiDay()): Promise<number> {
  const [r] = await rows<{ games_started: number }>(sql`select games_started from daily_game_usage where identity_key=${key} and day=${day}::date`);
  return r?.games_started ?? 0;
}

export async function economyState(user: PlayerUser | null, deviceId: string) {
  const day = saudiDay();
  const catalog = {
    extraGame: { id: 'extra-game', title: 'لعبة إضافية', desc: 'لعبة زيادة فوق ألعاب اليوم', price: EXTRA_GAME_PRICE },
    tripleUnlock: { id: 'triple-unlock', title: 'فتح جاوب أو بادل أو اعكس', desc: 'يفتح الطور نهائياً لحسابك', price: TRIPLE_UNLOCK_PRICE },
    cosmetics: COSMETIC_CATALOG,
    rules: { freeGamesPerDay: FREE_GAMES_PER_DAY, winPoints: WIN_POINTS, lossPoints: 0, note: 'الفوز يعطيك 10 نقاط، والخسارة ما تنقص منك أي نقطة' },
  };
  if (!user) {
    const used = await usageToday(`device:${deviceId}`, day).catch(() => 0);
    return {
      signedIn: false, balance: null, extraGames: 0,
      gamesToday: { freeLimit: FREE_GAMES_PER_DAY, freeUsed: Math.min(used, FREE_GAMES_PER_DAY), freeRemaining: Math.max(0, FREE_GAMES_PER_DAY - used), totalRemaining: Math.max(0, FREE_GAMES_PER_DAY - used) },
      tripleUnlocked: false, streak: 0, dailyReward: { available: false, amount: 0 },
      challenges: DAILY_CHALLENGES.map((c) => ({ ...c, progress: 0, claimed: false, complete: false })),
      cosmetics: { owned: [] as string[], equipped: {} as EquippedCosmetics }, catalog, transactions: [],
    };
  }
  const wallet = await ensureWallet(user.id);
  const used = await usageToday(`user:${user.id}`, day);
  const freeUsed = Math.min(used, FREE_GAMES_PER_DAY);
  const freeRemaining = Math.max(0, FREE_GAMES_PER_DAY - used);
  const nextStreak = wallet.last_daily_day === day ? wallet.streak : wallet.last_daily_day === previousSaudiDay(day) ? wallet.streak + 1 : 1;
  const [purchases, progress, transactions] = await Promise.all([
    rows<{ item_id: string }>(sql`select item_id from player_purchases where user_id=${user.id}`),
    rows<{ challenge_id: string; progress: number; claimed: boolean }>(sql`select challenge_id, progress, claimed from daily_challenge_progress where user_id=${user.id} and day=${day}::date`),
    rows<{ id: number; delta: number; balance_after: number; reason: string; created_at: string }>(sql`select id, delta, balance_after, reason, created_at from point_transactions where user_id=${user.id} order by id desc limit 50`),
  ]);
  return {
    signedIn: true, balance: wallet.balance, extraGames: wallet.extra_games,
    gamesToday: { freeLimit: FREE_GAMES_PER_DAY, freeUsed, freeRemaining, totalRemaining: freeRemaining + wallet.extra_games },
    tripleUnlocked: wallet.triple_unlocked, streak: wallet.streak,
    dailyReward: { available: wallet.last_daily_day !== day, amount: dailyRewardForStreak(nextStreak) },
    challenges: DAILY_CHALLENGES.map((c) => {
      const p = progress.find((x) => x.challenge_id === c.id);
      return { ...c, progress: Math.min(p?.progress ?? 0, c.target), claimed: Boolean(p?.claimed), complete: (p?.progress ?? 0) >= c.target };
    }),
    cosmetics: { owned: purchases.map((p) => p.item_id), equipped: wallet.equipped ?? {} },
    catalog,
    transactions: transactions.map((t) => ({ id: t.id, delta: t.delta, balanceAfter: t.balance_after, reason: t.reason, createdAt: t.created_at })),
  };
}

/** Atomically change points and append the ledger row. Ref keys make rewards idempotent. */
async function changePoints(userId: number, delta: number, reason: string, refKey?: string): Promise<number | null> {
  return db.transaction(async (tx) => {
    const exec = <T>(q: ReturnType<typeof sql>) => tx.execute(q) as unknown as Promise<T[]>;
    if (refKey) {
      const [seen] = await exec<{ id: number }>(sql`select id from point_transactions where ref_key=${refKey}`);
      if (seen) return null;
    }
    await exec(sql`insert into player_wallets (user_id) values (${userId}) on conflict do nothing`);
    const [w] = await exec<{ balance: number }>(sql`
      update player_wallets set balance = balance + ${delta}, updated_at = now()
      where user_id=${userId} and balance + ${delta} >= 0 returning balance`);
    if (!w) throw new GameError('نقاطك ما تكفي');
    await exec(sql`insert into point_transactions (user_id, delta, balance_after, reason, ref_key) values (${userId}, ${delta}, ${w.balance}, ${reason}, ${refKey ?? null})`);
    return w.balance;
  });
}

export async function claimDaily(user: PlayerUser) {
  const day = saudiDay();
  const wallet = await ensureWallet(user.id);
  if (wallet.last_daily_day === day) throw new GameError('استلمت مكافأة اليوم، تعال بكرا');
  const streak = wallet.last_daily_day === previousSaudiDay(day) ? wallet.streak + 1 : 1;
  const amount = dailyRewardForStreak(streak);
  await db.transaction(async (tx) => {
    const exec = <T>(q: ReturnType<typeof sql>) => tx.execute(q) as unknown as Promise<T[]>;
    const [claimed] = await exec<{ user_id: number }>(sql`
      update player_wallets set streak=${streak}, last_daily_day=${day}::date, balance=balance+${amount}, updated_at=now()
      where user_id=${user.id} and (last_daily_day is null or last_daily_day <> ${day}::date) returning user_id, balance`);
    if (!claimed) throw new GameError('استلمت مكافأة اليوم، تعال بكرا');
    const [w] = await exec<{ balance: number }>(sql`select balance from player_wallets where user_id=${user.id}`);
    await exec(sql`insert into point_transactions (user_id, delta, balance_after, reason, ref_key)
      values (${user.id}, ${amount}, ${w!.balance}, ${`مكافأة دخول يومية — سلسلة ${streak} يوم`}, ${`daily:${user.id}:${day}`})
      on conflict (ref_key) do nothing`);
  });
  return { amount, streak };
}

export async function buyItem(user: PlayerUser, itemId: string) {
  const wallet = await ensureWallet(user.id);
  if (itemId === 'extra-game') {
    await db.transaction(async (tx) => {
      const exec = <T>(q: ReturnType<typeof sql>) => tx.execute(q) as unknown as Promise<T[]>;
      const [w] = await exec<{ balance: number }>(sql`update player_wallets set balance=balance-${EXTRA_GAME_PRICE}, extra_games=extra_games+1, updated_at=now() where user_id=${user.id} and balance>=${EXTRA_GAME_PRICE} returning balance`);
      if (!w) throw new GameError('نقاطك ما تكفي — الفوز يعطيك 10 نقاط والخسارة ما تنقصك شيء');
      await exec(sql`insert into point_transactions (user_id,delta,balance_after,reason) values (${user.id},${-EXTRA_GAME_PRICE},${w.balance},'شراء لعبة إضافية')`);
    });
    return;
  }
  if (itemId === 'triple-unlock') {
    if (wallet.triple_unlocked) throw new GameError('الطور مفتوح عندك أصلاً');
    await db.transaction(async (tx) => {
      const exec = <T>(q: ReturnType<typeof sql>) => tx.execute(q) as unknown as Promise<T[]>;
      const [w] = await exec<{ balance: number }>(sql`update player_wallets set balance=balance-${TRIPLE_UNLOCK_PRICE}, triple_unlocked=true, updated_at=now() where user_id=${user.id} and balance>=${TRIPLE_UNLOCK_PRICE} and triple_unlocked=false returning balance`);
      if (!w) throw new GameError('نقاطك ما تكفي لفتح الطور — تحتاج 500 نقطة');
      await exec(sql`insert into point_transactions (user_id,delta,balance_after,reason,ref_key) values (${user.id},${-TRIPLE_UNLOCK_PRICE},${w.balance},'فتح طور جاوب أو بادل أو اعكس',${`triple:${user.id}`})`);
    });
    return;
  }
  const item = COSMETIC_CATALOG.find((c) => c.id === itemId);
  if (!item) throw new GameError('العنصر غير موجود');
  await db.transaction(async (tx) => {
    const exec = <T>(q: ReturnType<typeof sql>) => tx.execute(q) as unknown as Promise<T[]>;
    const [owned] = await exec(sql`select item_id from player_purchases where user_id=${user.id} and item_id=${itemId}`);
    if (owned) throw new GameError('العنصر عندك أصلاً');
    const [w] = await exec<{ balance: number }>(sql`update player_wallets set balance=balance-${item.price}, updated_at=now() where user_id=${user.id} and balance>=${item.price} returning balance`);
    if (!w) throw new GameError('نقاطك ما تكفي');
    await exec(sql`insert into player_purchases (user_id,item_id,price) values (${user.id},${itemId},${item.price})`);
    await exec(sql`insert into point_transactions (user_id,delta,balance_after,reason) values (${user.id},${-item.price},${w.balance},${`شراء ${item.title}`})`);
  });
}

export async function equipItem(user: PlayerUser, slot: string, itemId: string | null) {
  if (!['frame', 'nameColor', 'teamBadge'].includes(slot)) throw new GameError('خانة غير صالحة');
  const wallet = await ensureWallet(user.id);
  const equipped = { ...(wallet.equipped ?? {}) } as Record<string, string>;
  if (!itemId) delete equipped[slot];
  else {
    const item = COSMETIC_CATALOG.find((c) => c.id === itemId && c.slot === slot);
    if (!item) throw new GameError('العنصر غير موجود');
    const [owned] = await rows(sql`select item_id from player_purchases where user_id=${user.id} and item_id=${itemId}`);
    if (!owned) throw new GameError('اشترِ العنصر أولاً');
    equipped[slot] = itemId;
  }
  await rows(sql`update player_wallets set equipped=${JSON.stringify(equipped)}::jsonb, updated_at=now() where user_id=${user.id}`);
}

export async function claimChallenge(user: PlayerUser, challengeId: string) {
  const challenge = DAILY_CHALLENGES.find((c) => c.id === challengeId);
  if (!challenge) throw new GameError('التحدي غير موجود');
  const day = saudiDay();
  await db.transaction(async (tx) => {
    const exec = <T>(q: ReturnType<typeof sql>) => tx.execute(q) as unknown as Promise<T[]>;
    const [p] = await exec<{ progress: number; claimed: boolean }>(sql`select progress, claimed from daily_challenge_progress where user_id=${user.id} and day=${day}::date and challenge_id=${challengeId} for update`);
    if (!p || p.progress < challenge.target) throw new GameError('لسا ما كملت التحدي');
    if (p.claimed) throw new GameError('استلمت مكافأة التحدي أصلاً');
    await exec(sql`update daily_challenge_progress set claimed=true where user_id=${user.id} and day=${day}::date and challenge_id=${challengeId}`);
    await exec(sql`insert into player_wallets (user_id) values (${user.id}) on conflict do nothing`);
    const [w] = await exec<{ balance: number }>(sql`update player_wallets set balance=balance+${challenge.reward}, updated_at=now() where user_id=${user.id} returning balance`);
    await exec(sql`insert into point_transactions (user_id,delta,balance_after,reason,ref_key) values (${user.id},${challenge.reward},${w!.balance},${`تحدي يومي: ${challenge.title}`},${`challenge:${user.id}:${day}:${challengeId}`}) on conflict (ref_key) do nothing`);
  });
}

/**
 * Charge every real participant one game at match start, atomically.
 * Free daily games first, then purchased extra games. Nobody is charged if anyone cannot play.
 */
export async function chargeMatchStart(participants: EconomyIdentity[], variant: string, host: EconomyIdentity) {
  const day = saudiDay();
  const unique = [...new Map(participants.map((p) => [identityKey(p), p])).values()];
  await db.transaction(async (tx) => {
    const exec = <T>(q: ReturnType<typeof sql>) => tx.execute(q) as unknown as Promise<T[]>;
    if (variant === 'triple') {
      if (!host.userId) throw new GameError('طور جاوب أو بادل أو اعكس مقفل — سجّل بـGoogle وافتحه بـ500 نقطة من المتجر');
      await exec(sql`insert into player_wallets (user_id) values (${host.userId}) on conflict do nothing`);
      const [w] = await exec<{ triple_unlocked: boolean }>(sql`select triple_unlocked from player_wallets where user_id=${host.userId} for update`);
      if (!w?.triple_unlocked) throw new GameError('طور جاوب أو بادل أو اعكس مقفل عندك — افتحه بـ500 نقطة من المتجر');
    }
    // Lock/check everyone first.
    const plan: { p: EconomyIdentity; useExtra: boolean }[] = [];
    for (const p of unique) {
      const key = identityKey(p);
      const [u] = await exec<{ games_started: number }>(sql`select games_started from daily_game_usage where identity_key=${key} and day=${day}::date for update`);
      const used = u?.games_started ?? 0;
      if (used < FREE_GAMES_PER_DAY) plan.push({ p, useExtra: false });
      else if (p.userId) {
        await exec(sql`insert into player_wallets (user_id) values (${p.userId}) on conflict do nothing`);
        const [w] = await exec<{ extra_games: number }>(sql`select extra_games from player_wallets where user_id=${p.userId} for update`);
        if ((w?.extra_games ?? 0) > 0) plan.push({ p, useExtra: true });
        else throw new GameError('خلصت ألعاب أحد اللاعبين اليوم — يقدر يشتري لعبة إضافية بـ100 نقطة من المتجر، أو ينتظر بكرا');
      } else throw new GameError('خلصت ألعاب أحد اللاعبين اليوم — سجّل بـGoogle عشان تقدر تشتري لعبة إضافية، أو انتظر بكرا');
    }
    for (const { p, useExtra } of plan) {
      const key = identityKey(p);
      await exec(sql`insert into daily_game_usage (identity_key,day,games_started) values (${key},${day}::date,1)
        on conflict (identity_key,day) do update set games_started=daily_game_usage.games_started+1`);
      if (useExtra && p.userId) await exec(sql`update player_wallets set extra_games=extra_games-1, updated_at=now() where user_id=${p.userId} and extra_games>0`);
    }
  });
}

export type MatchRewardParticipant = EconomyIdentity & { won: boolean; swapSuccess: boolean };

/**
 * Completed match only. Winners get +10; losers lose NOTHING (Abdullah's rule).
 * One claim row per identity makes reconnects/repeated finish calls harmless.
 */
export async function rewardCompletedMatch(matchKey: string, participants: MatchRewardParticipant[]) {
  const day = saudiDay();
  for (const p of participants) {
    const key = identityKey(p);
    const inserted = await rows<{ match_key: string }>(sql`
      insert into economy_match_claims (match_key,identity_key,user_id,day,won,swap_success)
      values (${matchKey},${key},${p.userId},${day}::date,${p.won},${p.swapSuccess})
      on conflict (match_key,identity_key) do nothing returning match_key`);
    if (!inserted.length || !p.userId) continue;
    const bump = async (challengeId: string, by: number) => {
      if (!by) return;
      await rows(sql`insert into daily_challenge_progress (user_id,day,challenge_id,progress) values (${p.userId},${day}::date,${challengeId},${by})
        on conflict (user_id,day,challenge_id) do update set progress=daily_challenge_progress.progress+${by}`);
    };
    await bump('play-3', 1);
    await bump('win-1', p.won ? 1 : 0);
    await bump('swap-1', p.swapSuccess ? 1 : 0);
    if (p.won) await changePoints(p.userId, WIN_POINTS, 'فوز بمباراة كاملة', `win:${matchKey}:${p.userId}`);
    // Loss: deliberately no transaction and no deduction, ever.
  }
}

export async function cosmeticsForDevices(deviceIds: string[]): Promise<Map<string, PublicCosmetics>> {
  const out = new Map<string, PublicCosmetics>();
  if (!deviceIds.length) return out;
  try {
    const found = await rows<{ device_id: string; equipped: EquippedCosmetics; avatar_url: string | null }>(sql`
      select l.device_id, coalesce(w.equipped,'{}'::jsonb) as equipped, u.avatar_url
      from player_device_links l join player_users u on u.id=l.user_id
      left join player_wallets w on w.user_id=l.user_id
      where l.device_id in ${sql`(${sql.join(deviceIds.map((d) => sql`${d}`), sql`, `)})`}`);
    for (const r of found) out.set(r.device_id, { ...(r.equipped ?? {}), avatarUrl: r.avatar_url });
  } catch { /* cosmetics never break a match */ }
  return out;
}

export const newMatchKey = (code: string) => `${code}:${randomUUID()}`;
export const matchKeyFor = (code: string, startedAt: number) => createHash('sha256').update(`${code}:${startedAt}`).digest('hex').slice(0, 40);

async function currentUser(req: FastifyRequest): Promise<PlayerUser | null> {
  const token = (req as FastifyRequest & { cookies?: Record<string, string> }).cookies?.[PLAYER_COOKIE];
  return playerUserFromCookieHeader(token ? `${PLAYER_COOKIE}=${encodeURIComponent(token)}` : req.headers.cookie);
}

export async function registerEconomy(app: FastifyInstance) {
  const csrf = (req: FastifyRequest) => req.headers['x-requested-with'] === 'fetch';
  app.get<{ Querystring: { deviceId?: string } }>('/api/economy/me', { config: { rateLimit: { max: 120, timeWindow: '1 minute' } } }, async (req, reply) => {
    const deviceId = req.query.deviceId ?? '';
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(deviceId)) return reply.code(400).send({ error: 'معرّف جهاز غير صالح' });
    return economyState(await currentUser(req), deviceId);
  });
  const post = (path: string, fn: (user: PlayerUser, body: Record<string, unknown>) => Promise<unknown>) =>
    app.post(path, { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (req, reply) => {
      if (!csrf(req)) return reply.code(403).send({ error: 'Forbidden' });
      const user = await currentUser(req);
      if (!user) return reply.code(401).send({ error: 'سجّل بـGoogle عشان تنحفظ نقاطك وتقدر تشتري من المتجر' });
      try {
        const result = await fn(user, (req.body ?? {}) as Record<string, unknown>);
        return { ok: true, result, state: await economyState(user, 'device0000') };
      } catch (err) {
        if (err instanceof GameError) return reply.code(400).send({ error: err.message });
        throw err;
      }
    });
  post('/api/economy/claim-daily', (u) => claimDaily(u));
  post('/api/economy/buy', (u, b) => buyItem(u, String(b.itemId ?? '')));
  post('/api/economy/equip', (u, b) => equipItem(u, String(b.slot ?? ''), b.itemId ? String(b.itemId) : null));
  post('/api/economy/claim-challenge', (u, b) => claimChallenge(u, String(b.challengeId ?? '')));
}
