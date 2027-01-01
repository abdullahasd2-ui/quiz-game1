import type { CSSProperties, ReactNode } from 'react';
import { BrandIcon, type BrandIconName } from '@/brand/BrandIcon';
import { ICON_TITLES } from '@/brand/names';
import { cn } from '@/lib/utils';

/**
 * Equipped cosmetics as they may arrive on a room view (team / member / solo player):
 * `frame`, `nameColor`, `teamBadge` — each either a catalog id, a colour, or a small object.
 * Read defensively: an unknown shape renders exactly as before, never breaks a screen.
 */
export type ViewCosmetics = { frame?: unknown; nameColor?: unknown; teamBadge?: unknown; avatarUrl?: string | null };

export function cosmeticsOf(entity: unknown): ViewCosmetics {
  if (!entity || typeof entity !== 'object') return {};
  const o = entity as Record<string, unknown>;
  const nested = o.cosmetics && typeof o.cosmetics === 'object' ? (o.cosmetics as Record<string, unknown>) : {};
  return {
    frame: o.frame ?? nested.frame,
    nameColor: o.nameColor ?? nested.nameColor,
    teamBadge: o.teamBadge ?? nested.teamBadge,
    avatarUrl: typeof (o.avatarUrl ?? nested.avatarUrl) === 'string' ? ((o.avatarUrl ?? nested.avatarUrl) as string) : null,
  };
}

/** Named colours a catalog id may carry («frame-gold», «name-cyan»…) → the game's own palette. */
const PALETTE: [RegExp, string][] = [
  [/gold|ذهبي/, '#f7c948'],
  [/orange|برتقالي/, '#ff6b35'],
  [/cyan|sky|سماوي/, '#38bdf8'],
  [/blue|أزرق|ازرق/, '#3498db'],
  [/purple|violet|بنفسجي/, '#a855f7'],
  [/pink|وردي/, '#f472b6'],
  [/green|أخضر|اخضر/, '#2fd08f'],
  [/red|أحمر|احمر/, '#f25c78'],
  [/rainbow|قوس/, 'linear-gradient(90deg,#f25c78,#f7c948,#2fd08f,#38bdf8,#a855f7)'],
];

/** A colour/gradient out of whatever the server sent (hex, css, or an id naming a colour), else null. */
export function colorOf(value: unknown): string | null {
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    return colorOf(o.color ?? o.value ?? o.css ?? o.id ?? o.name);
  }
  if (typeof value !== 'string' || !value.trim()) return null;
  const s = value.trim();
  if (/^#([0-9a-f]{3,8})$/i.test(s) || /^(rgb|hsl|oklch|linear-gradient|radial-gradient)\(/i.test(s)) return s;
  return PALETTE.find(([re]) => re.test(s.toLowerCase()))?.[1] ?? null;
}

const isGradient = (c: string) => c.includes('gradient');

/** Name text in its bought colour (a gradient clips to the letters). */
export function nameStyle(value: unknown): CSSProperties | undefined {
  const c = colorOf(value);
  if (!c) return undefined;
  return isGradient(c)
    ? { backgroundImage: c, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }
    : { color: c, textShadow: `0 0 14px ${c}66` };
}

/** A bought frame: a glowing ring around whatever it wraps (avatar, badge). */
export function frameStyle(value: unknown): CSSProperties | undefined {
  const c = colorOf(value);
  if (!c) return undefined;
  return isGradient(c)
    ? { backgroundImage: c, padding: 2, boxShadow: '0 0 16px rgba(247,201,72,0.45)' }
    : { boxShadow: `0 0 0 2px ${c}, 0 0 16px ${c}88` };
}

const isBrandIcon = (s: string): s is BrandIconName => s in ICON_TITLES;

/** A badge mark: brand icon name, image url, or a short glyph the server chose. */
export function BadgeMark({ value, size = '1.15em', fallback }: { value: unknown; size?: string; fallback?: BrandIconName }) {
  const raw =
    value && typeof value === 'object'
      ? ((value as Record<string, unknown>).icon ?? (value as Record<string, unknown>).id ?? (value as Record<string, unknown>).name)
      : value;
  if (typeof raw === 'string' && raw.trim()) {
    const s = raw.trim();
    if (isBrandIcon(s)) return <BrandIcon name={s} size={size} />;
    if (/^(https?:|data:|\/)/.test(s)) return <img src={s} alt="" className="inline-block shrink-0 rounded-full object-cover align-[-0.25em]" style={{ width: size, height: size }} referrerPolicy="no-referrer" />;
    // A catalog id like «badge-crown» names its mark after the dash.
    const tail = s.split(/[-_]/).pop() ?? '';
    if (isBrandIcon(tail)) return <BrandIcon name={tail} size={size} />;
    const cat = `cat-${tail}`;
    if (isBrandIcon(cat)) return <BrandIcon name={cat} size={size} />;
    if (s.length <= 3) return <span aria-hidden>{s}</span>;
  }
  return fallback ? <BrandIcon name={fallback} size={size} /> : null;
}

/** A team/player name wearing its cosmetics: badge before it, bought colour on the letters. */
export function CosmeticName({ name, cosmetics, className }: { name: ReactNode; cosmetics?: ViewCosmetics; className?: string }) {
  const c = cosmetics ?? {};
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1', className)}>
      {c.teamBadge != null && <BadgeMark value={c.teamBadge} />}
      <span className="truncate" style={nameStyle(c.nameColor)}>
        {name}
      </span>
    </span>
  );
}

/** Wraps an avatar/icon in its bought frame (plain passthrough when none). */
export function Framed({ cosmetics, className, children }: { cosmetics?: ViewCosmetics; className?: string; children: ReactNode }) {
  const style = frameStyle(cosmetics?.frame);
  if (!style) return <>{children}</>;
  return (
    <span className={cn('inline-grid shrink-0 place-items-center rounded-full', className)} style={style}>
      {children}
    </span>
  );
}
