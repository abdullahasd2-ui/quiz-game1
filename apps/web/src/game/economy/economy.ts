import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { serverUrl } from '@/lib/server';
import { deviceId } from '../connection';
import { usePlayerAuth } from '../PlayerAuth';

/**
 * Points economy («المتجر» / «حسابي») — client side of the fixed API contract:
 *   GET  /api/economy/me?deviceId=…
 *   POST /api/economy/claim-daily | /buy {itemId} | /equip {slot,itemId} | /claim-challenge {challengeId}
 * The catalog and a few nested shapes are read tolerantly (id/title|name, price|cost, kind|slot, …)
 * so a server-side rename of a display field never blanks the store.
 */

export type CosmeticSlot = 'frame' | 'nameColor' | 'teamBadge';

export type CatalogItem = {
  id: string;
  title: string;
  desc: string;
  price: number;
  /** Raw kind/slot as the server sent it (kept for the equip call, which echoes the server's own word). */
  kind: string;
  /** Normalised cosmetic slot, or null for extra-game / triple-unlock / anything else. */
  slot: CosmeticSlot | null;
  color: string | null;
  icon: string | null;
  value: string | null;
};

export type Challenge = {
  id: string;
  title: string;
  desc: string;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
  complete: boolean;
};

export type Transaction = {
  id: string;
  delta: number;
  balanceAfter: number | null;
  reason: string;
  createdAt: string | number | null;
};

export type Economy = {
  signedIn: boolean;
  balance: number;
  extraGames: number;
  gamesToday: { freeLimit: number; freeUsed: number; freeRemaining: number; totalRemaining: number };
  tripleUnlocked: boolean;
  streak: number;
  dailyReward: { available: boolean; amount: number };
  challenges: Challenge[];
  cosmetics: { owned: string[]; equipped: Partial<Record<CosmeticSlot, string | null>> };
  catalog: CatalogItem[];
  transactions: Transaction[];
};

export const EXTRA_GAME_ID = 'extra-game';
export const TRIPLE_UNLOCK_ID = 'triple-unlock';
export const EXTRA_GAME_PRICE = 100;
export const TRIPLE_UNLOCK_PRICE = 500;
/** Purchases at or above this ask first («تأكيد قبل الشراء الكبير»). */
export const CONFIRM_PRICE = 250;

type Raw = Record<string, unknown>;
const asObj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {});
const asArr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asNum = (v: unknown, fallback = 0): number => {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : fallback;
};
const asStr = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : typeof v === 'number' ? String(v) : null);
const pick = (o: Raw, ...keys: string[]): unknown => keys.map((k) => o[k]).find((v) => v !== undefined && v !== null);

/** Which cosmetic slot a catalog entry belongs to, from its kind/slot/id wording (Arabic or English). */
export function slotOf(kind: string, id = ''): CosmeticSlot | null {
  const s = `${kind} ${id}`.toLowerCase();
  if (/frame|border|إطار|اطار/.test(s)) return 'frame';
  if (/name_?colou?r|colou?r|لون/.test(s)) return 'nameColor';
  if (/badge|emblem|شعار|شارة/.test(s)) return 'teamBadge';
  return null;
}

function normItem(raw: unknown): CatalogItem | null {
  const o = asObj(raw);
  const id = asStr(pick(o, 'id', 'itemId', 'key', 'slug'));
  if (!id) return null;
  const kind = asStr(pick(o, 'slot', 'kind', 'type', 'category')) ?? '';
  return {
    id,
    title: asStr(pick(o, 'title', 'name', 'label')) ?? id,
    desc: asStr(pick(o, 'desc', 'description', 'subtitle')) ?? '',
    price: asNum(pick(o, 'price', 'cost', 'points')),
    kind,
    slot: slotOf(kind, id),
    color: asStr(pick(o, 'color', 'colour', 'hex')),
    icon: asStr(pick(o, 'icon', 'emoji', 'image', 'imageUrl')),
    value: asStr(pick(o, 'value', 'css', 'style')),
  };
}

function normCatalog(raw: unknown): CatalogItem[] {
  const list = Array.isArray(raw) ? raw : asArr(asObj(raw).items ?? asObj(raw).catalog);
  const items = list.map(normItem).filter((i): i is CatalogItem => i !== null);
  // The two staples always exist in the UI, even if the catalog omits them.
  if (!items.some((i) => i.id === EXTRA_GAME_ID))
    items.unshift({ id: EXTRA_GAME_ID, title: 'لعبة إضافية اليوم', desc: 'لعبة زيادة فوق ألعابك المجانية اليوم', price: EXTRA_GAME_PRICE, kind: 'extra-game', slot: null, color: null, icon: 'game', value: null });
  if (!items.some((i) => i.id === TRIPLE_UNLOCK_ID))
    items.push({ id: TRIPLE_UNLOCK_ID, title: 'فتح طور «جاوب أو بادل أو اعكس»', desc: 'ثلاث خيارات في كل جولة — يُفتح مرة وحدة ويبقى لك', price: TRIPLE_UNLOCK_PRICE, kind: 'unlock', slot: null, color: null, icon: 'reverse', value: null });
  return items;
}

function normCosmetics(raw: unknown): Economy['cosmetics'] {
  const o = asObj(raw);
  const owned = asArr(o.owned)
    .map((v) => (typeof v === 'string' ? v : asStr(pick(asObj(v), 'id', 'itemId'))))
    .filter((v): v is string => Boolean(v));
  const equipped: Economy['cosmetics']['equipped'] = {};
  const eq = o.equipped;
  if (Array.isArray(eq)) {
    for (const entry of eq) {
      const e = asObj(entry);
      const slot = slotOf(asStr(pick(e, 'slot', 'kind')) ?? '');
      if (slot) equipped[slot] = asStr(pick(e, 'itemId', 'id'));
    }
  } else {
    for (const [k, v] of Object.entries(asObj(eq))) {
      const slot = slotOf(k) ?? (k === 'frame' || k === 'nameColor' || k === 'teamBadge' ? k : null);
      if (slot) equipped[slot] = typeof v === 'string' ? v : asStr(pick(asObj(v), 'id', 'itemId'));
    }
  }
  return { owned, equipped };
}

export function normalizeEconomy(raw: unknown): Economy {
  const o = asObj(raw);
  const games = asObj(pick(o, 'gamesToday', 'games', 'daily'));
  const freeLimit = asNum(pick(games, 'freeLimit', 'limit'));
  const freeUsed = asNum(pick(games, 'freeUsed', 'used'));
  const extraGames = asNum(pick(o, 'extraGames', 'extra'));
  const freeRemaining = asNum(pick(games, 'freeRemaining'), Math.max(0, freeLimit - freeUsed));
  const daily = asObj(pick(o, 'dailyReward', 'daily'));
  const streakRaw = pick(o, 'streak', 'streakDays');
  return {
    signedIn: Boolean(pick(o, 'signedIn', 'signed_in')),
    balance: asNum(pick(o, 'balance', 'points')),
    extraGames,
    gamesToday: {
      freeLimit,
      freeUsed,
      freeRemaining,
      totalRemaining: asNum(pick(games, 'totalRemaining', 'remaining'), freeRemaining + extraGames),
    },
    tripleUnlocked: Boolean(pick(o, 'tripleUnlocked', 'triple')),
    streak: typeof streakRaw === 'object' && streakRaw !== null ? asNum(pick(asObj(streakRaw), 'current', 'days', 'count')) : asNum(streakRaw),
    dailyReward: {
      available: Boolean(pick(daily, 'available')) && !daily.claimed,
      amount: asNum(pick(daily, 'amount', 'reward', 'points')),
    },
    challenges: asArr(o.challenges).map((c) => {
      const x = asObj(c);
      const target = asNum(pick(x, 'target', 'goal'), 1);
      const progress = asNum(pick(x, 'progress', 'current'));
      return {
        id: asStr(pick(x, 'id', 'challengeId', 'key')) ?? '',
        title: asStr(pick(x, 'title', 'name')) ?? 'تحدي',
        desc: asStr(pick(x, 'desc', 'description')) ?? '',
        target,
        progress,
        reward: asNum(pick(x, 'reward', 'points', 'amount')),
        claimed: Boolean(x.claimed),
        complete: Boolean(x.complete ?? x.completed ?? progress >= target),
      };
    }),
    cosmetics: normCosmetics(o.cosmetics),
    catalog: normCatalog(o.catalog),
    transactions: asArr(pick(o, 'transactions', 'history')).map((t, i) => {
      const x = asObj(t);
      return {
        id: asStr(pick(x, 'id')) ?? `tx-${i}`,
        delta: asNum(pick(x, 'delta', 'amount', 'points')),
        balanceAfter: pick(x, 'balanceAfter', 'balance') === undefined ? null : asNum(pick(x, 'balanceAfter', 'balance')),
        reason: asStr(pick(x, 'reason', 'type', 'label', 'desc')) ?? '',
        createdAt: (pick(x, 'createdAt', 'at', 'date') as string | number | undefined) ?? null,
      };
    }),
  };
}

/** A mutation reply may carry the fresh economy (bare, or under economy/me), or nothing but ok. */
function economyFromReply(data: unknown): Economy | null {
  const o = asObj(data);
  const candidate = o.economy ?? o.me ?? (o.balance !== undefined || o.gamesToday !== undefined ? o : null);
  return candidate ? normalizeEconomy(candidate) : null;
}

async function economyFetch(path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(serverUrl(path), {
    credentials: 'same-origin',
    headers: { 'x-requested-with': 'fetch', ...(init?.body ? { 'content-type': 'application/json' } : {}) },
    ...init,
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const o = asObj(data);
    throw new Error(asStr(pick(o, 'error', 'message')) ?? 'صار خطأ، جرّب مرة ثانية');
  }
  return data;
}

export const economyKey = (who: string) => ['economy-me', who] as const;

/** The player's economy; refetched when the signed-in account changes. Guests are counted by device. */
export function useEconomy() {
  const { user } = usePlayerAuth();
  const who = user ? `user-${user.id}` : 'guest';
  return useQuery({
    queryKey: economyKey(who),
    queryFn: async () => normalizeEconomy(await economyFetch(`/api/economy/me?deviceId=${encodeURIComponent(deviceId())}`)),
    staleTime: 15_000,
    retry: 1,
  });
}

type Action = { path: string; body?: Record<string, unknown>; success: string };

/** One economy action (claim / buy / equip) with its toast; the fresh state replaces the cached one. */
export function useEconomyAction() {
  const { user } = usePlayerAuth();
  const who = user ? `user-${user.id}` : 'guest';
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ path, body }: Action) =>
      economyFetch(path, { method: 'POST', ...(body ? { body: JSON.stringify(body) } : {}) }),
    onSuccess: (data, action) => {
      const fresh = economyFromReply(data);
      if (fresh) qc.setQueryData(economyKey(who), fresh);
      else void qc.invalidateQueries({ queryKey: economyKey(who) });
      // The server may phrase the outcome itself («انفتح الطور!»); prefer it over our default.
      const said = asStr(pick(asObj(data), 'message', 'notice'));
      toast.success(said ?? action.success);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'صار خطأ، جرّب مرة ثانية'),
  });
}

export const fmt = (n: number) => n.toLocaleString('ar-SA-u-nu-latn');

/** Transaction reasons: server codes in Arabic; anything already written out passes through. */
const REASONS: Record<string, string> = {
  daily_reward: 'مكافأة يومية',
  daily: 'مكافأة يومية',
  challenge: 'إتمام تحدي',
  challenge_reward: 'إتمام تحدي',
  game_win: 'فوز بلعبة',
  win: 'فوز بلعبة',
  game_played: 'لعب مباراة',
  game: 'لعب مباراة',
  extra_game: 'شراء لعبة إضافية',
  'extra-game': 'شراء لعبة إضافية',
  triple_unlock: 'فتح طور «اعكس»',
  'triple-unlock': 'فتح طور «اعكس»',
  cosmetic: 'شراء تجميلي',
  purchase: 'شراء من المتجر',
  buy: 'شراء من المتجر',
  streak: 'مكافأة سلسلة الأيام',
  signup: 'مكافأة التسجيل',
  welcome: 'مكافأة الترحيب',
  refund: 'استرجاع نقاط',
  admin: 'تعديل من الإدارة',
};
export const reasonLabel = (reason: string) => REASONS[reason] ?? REASONS[reason.toLowerCase()] ?? (reason || 'حركة نقاط');

export function txDate(createdAt: string | number | null): string {
  if (createdAt === null) return '';
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('ar-SA-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
