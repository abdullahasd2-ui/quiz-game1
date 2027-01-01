import { describe, expect, it } from 'vitest';
import { COSMETIC_CATALOG, DAILY_CHALLENGES, EXTRA_GAME_PRICE, TRIPLE_UNLOCK_PRICE, dailyRewardForStreak, pointsForResult, saudiDay, soloWinFlags, teamWinFlags } from './economy';

describe('economy rules', () => {
  it('prices match Abdullah decisions', () => {
    expect(EXTRA_GAME_PRICE).toBe(100);
    expect(TRIPLE_UNLOCK_PRICE).toBe(500);
    expect(DAILY_CHALLENGES.find((c) => c.id === 'play-3')?.reward).toBe(30);
    expect(new Set(COSMETIC_CATALOG.map((c) => c.slot))).toEqual(new Set(['frame', 'nameColor', 'teamBadge']));
  });
  it('daily reward is small and capped', () => {
    expect([1, 2, 6, 30].map(dailyRewardForStreak)).toEqual([5, 6, 10, 10]);
  });
  it('Saudi day rolls at Riyadh midnight', () => {
    expect(saudiDay(new Date('2027-01-01T20:59:00Z'))).toBe('2027-01-01');
    expect(saudiDay(new Date('2027-01-01T21:00:00Z'))).toBe('2027-01-02');
  });
  it('every member of winning team gets full 10, losers lose nothing', () => {
    const flags = teamWinFlags([900, 300], [0, 0, 0, 1, 1]);
    expect(flags).toEqual([true, true, true, false, false]);
    expect(flags.map(pointsForResult)).toEqual([10, 10, 10, 0, 0]);
    expect(teamWinFlags([500, 500], [0, 1]).map(pointsForResult)).toEqual([0, 0]);
  });
  it('solo winner alone gets 10; tied top gets none', () => {
    expect(soloWinFlags([100, 900, 300]).map(pointsForResult)).toEqual([0, 10, 0]);
    expect(soloWinFlags([900, 900, 300]).map(pointsForResult)).toEqual([0, 0, 0]);
  });
});
