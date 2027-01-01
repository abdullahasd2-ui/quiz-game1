/** Account economy outside a match. Match/question points are unchanged. */
export const FREE_GAMES_PER_DAY = 3;
export const WIN_POINTS = 10;
export const EXTRA_GAME_PRICE = 100;
export const TRIPLE_UNLOCK_PRICE = 500;
export const ECONOMY_TIME_ZONE = 'Asia/Riyadh';

export type CosmeticSlot = 'frame' | 'nameColor' | 'teamBadge';
export type CosmeticItem = {
  id: string;
  slot: CosmeticSlot;
  title: string;
  desc: string;
  price: number;
  /** CSS colour / gradient drawn from the game's own palette. */
  value: string;
  icon: string;
};

export const COSMETIC_CATALOG: CosmeticItem[] = [
  { id: 'frame-gold', slot: 'frame', title: 'إطار جيم الذهبي', desc: 'إطار ذهبي حول صورتك', price: 60, value: '#F7C948', icon: 'jim' },
  { id: 'frame-cyan', slot: 'frame', title: 'إطار بيبو السماوي', desc: 'إطار سماوي حول صورتك', price: 60, value: '#38BDF8', icon: 'bibo' },
  { id: 'frame-purple', slot: 'frame', title: 'إطار اعكس البنفسجي', desc: 'إطار بنفسجي حول صورتك', price: 120, value: '#A879F2', icon: 'reverse' },
  { id: 'frame-rainbow', slot: 'frame', title: 'إطار النقاط المربعة', desc: 'ألوان نقاط جاوب وبادل حول صورتك', price: 250, value: 'linear-gradient(135deg,#F7C948,#F472B6,#38BDF8)', icon: 'sparkle' },
  { id: 'name-gold', slot: 'nameColor', title: 'اسم ذهبي', desc: 'لون اسمك ذهبي في اللوبي والمباراة', price: 50, value: '#F7C948', icon: 'answer' },
  { id: 'name-cyan', slot: 'nameColor', title: 'اسم سماوي', desc: 'لون اسمك سماوي في اللوبي والمباراة', price: 50, value: '#38BDF8', icon: 'swap' },
  { id: 'name-pink', slot: 'nameColor', title: 'اسم وردي', desc: 'لون اسمك وردي في اللوبي والمباراة', price: 100, value: '#F472B6', icon: 'flip' },
  { id: 'name-green', slot: 'nameColor', title: 'اسم أخضر', desc: 'لون اسمك أخضر في اللوبي والمباراة', price: 100, value: '#2FD08F', icon: 'correct' },
  { id: 'badge-falcon', slot: 'teamBadge', title: 'شعار الصقور', desc: 'شارة فريقك في اللوبي والمباراة', price: 80, value: '#F7C948', icon: 'cat-falcon' },
  { id: 'badge-crown', slot: 'teamBadge', title: 'شعار التاج', desc: 'شارة تاج لفريقك', price: 150, value: '#F7C948', icon: 'crown' },
  { id: 'badge-castle', slot: 'teamBadge', title: 'شعار القلعة', desc: 'شارة قلعة لفريقك', price: 200, value: '#A879F2', icon: 'castle' },
  { id: 'badge-bolt', slot: 'teamBadge', title: 'شعار البرق', desc: 'شارة برق لفريقك', price: 120, value: '#38BDF8', icon: 'bolt' },
];

export type DailyChallenge = { id: string; title: string; desc: string; target: number; reward: number };
export const DAILY_CHALLENGES: DailyChallenge[] = [
  { id: 'play-3', title: 'العب 3 مباريات', desc: 'أكمل ثلاث مباريات اليوم', target: 3, reward: 30 },
  { id: 'win-1', title: 'افز مرة', desc: 'افز بمباراة كاملة اليوم', target: 1, reward: 15 },
  { id: 'swap-1', title: 'ازرف ببادل', desc: 'بادل بنجاح مرة وحدة اليوم', target: 1, reward: 10 },
];

/** 5 points, +1 for each extra consecutive day, capped at 10. */
export function dailyRewardForStreak(streak: number): number {
  return 5 + Math.min(Math.max(streak - 1, 0), 5);
}

/** Calendar day in Saudi Arabia (YYYY-MM-DD), independent of the server's zone. */
export function saudiDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ECONOMY_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function previousSaudiDay(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export type EquippedCosmetics = Partial<Record<CosmeticSlot, string>>;
export type PublicCosmetics = EquippedCosmetics & { avatarUrl?: string | null };

/** Win distribution: every signed-in member of the winning team gets the full +10 (never split);
 *  solo winner alone gets +10; losers and draws get 0 and lose nothing. */
export function teamWinFlags(scores: [number, number], teams: number[]): boolean[] {
  if (scores[0] === scores[1]) return teams.map(() => false);
  const winner = scores[0] > scores[1] ? 0 : 1;
  return teams.map((t) => t === winner);
}
export function soloWinFlags(scores: number[]): boolean[] {
  const top = Math.max(...scores);
  const winners = scores.filter((s) => s === top).length;
  return scores.map((s) => winners === 1 && s === top);
}
export const pointsForResult = (won: boolean) => (won ? WIN_POINTS : 0);
