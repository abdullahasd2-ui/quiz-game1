import { describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { db } from './db/client';
import { buyItem, chargeMatchStart, claimDaily, economyState, rewardCompletedMatch } from './economy';

const rows = <T>(q: ReturnType<typeof sql>) => db.execute(q) as unknown as Promise<T[]>;
async function makeUser(name: string) {
  const [u] = await rows<{ id: number; display_name: string }>(sql`insert into player_users (display_name,email) values (${name},${`${name}@test.dev`}) returning id, display_name`);
  return { id: u!.id, displayName: u!.display_name, email: `${name}@test.dev`, avatarUrl: null };
}
const balance = async (id: number) => (await rows<{ balance: number }>(sql`select balance from player_wallets where user_id=${id}`))[0]?.balance ?? 0;

describe('account economy (database)', () => {
  it('every winning-team member gets full +10, losers lose nothing, repeats pay nothing', async () => {
    const [a, b, c, d] = await Promise.all([makeUser('win-a'), makeUser('win-b'), makeUser('lose-c'), makeUser('guest-d')]);
    const parts = [
      { deviceId: 'dev-a', userId: a.id, won: true, swapSuccess: true },
      { deviceId: 'dev-b', userId: b.id, won: true, swapSuccess: false },
      { deviceId: 'dev-c', userId: c.id, won: false, swapSuccess: false },
      { deviceId: 'dev-d', userId: null, won: true, swapSuccess: false },
    ];
    await rewardCompletedMatch('match-team-1', parts);
    await rewardCompletedMatch('match-team-1', parts); // reconnect / repeated finish
    expect(await balance(a.id)).toBe(10);
    expect(await balance(b.id)).toBe(10);
    expect(await balance(c.id)).toBe(0);
    const tx = await rows(sql`select * from point_transactions where user_id=${c.id}`);
    expect(tx).toHaveLength(0); // loss creates no deduction, ever
    void d;
  });

  it('daily reward once, extra game and triple purchases deduct only by choice', async () => {
    const u = await makeUser('buyer');
    await rows(sql`insert into player_wallets (user_id,balance) values (${u.id},700)`);
    await claimDaily(u);
    await expect(claimDaily(u)).rejects.toThrow('استلمت مكافأة اليوم');
    await buyItem(u, 'extra-game');
    await buyItem(u, 'triple-unlock');
    const state = await economyState(u, 'dev-buyer');
    expect(state.balance).toBe(700 + 5 - 100 - 500);
    expect(state.extraGames).toBe(1);
    expect(state.tripleUnlocked).toBe(true);
    expect(state.transactions.map((t) => t.delta)).toEqual([-500, -100, 5]);
  });

  it('charges at match start only and blocks when a participant is out of games', async () => {
    const host = await makeUser('host');
    const guest = { deviceId: 'guest-device-1', userId: null };
    const me = { deviceId: 'host-device', userId: host.id };
    for (let i = 0; i < 3; i++) await chargeMatchStart([me, guest], 'swap', me);
    await expect(chargeMatchStart([me, guest], 'swap', me)).rejects.toThrow('خلصت ألعاب');
    const state = await economyState(null, guest.deviceId);
    expect(state.gamesToday.totalRemaining).toBe(0);
  });

  it('triple is locked for guests and for accounts that have not unlocked it', async () => {
    const u = await makeUser('locked');
    const me = { deviceId: 'locked-device', userId: u.id };
    const guest = { deviceId: 'guest-device-2', userId: null };
    await expect(chargeMatchStart([me, guest], 'triple', guest)).rejects.toThrow('مقفل');
    await expect(chargeMatchStart([me, guest], 'triple', me)).rejects.toThrow('مقفل');
  });
});
