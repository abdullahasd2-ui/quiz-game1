import { Fragment, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * The game's own icons («ج و ب», Kufi letters ج and ب and their square dots), drawn by scripts/brand/kufi_icons.py.
 * Every icon has a full drawing (face, keyline, halo) and a "-mini" form (thicker, no face) for buttons and chips.
 * Sized in em so it follows the surrounding text size; `full` picks the full drawing for large places.
 */
const files = import.meta.glob('./icons/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const url = (n: string) => files[`./icons/${n}.svg`];

export type BrandIconName =
  | 'jim' | 'bibo' | 'answer' | 'swap' | 'reverse' | 'flip' | 'correct' | 'wrong' | 'swapped'
  | 'win' | 'loss' | 'draw' | 'challenge' | 'time' | 'points' | 'hide' | 'box' | 'box-open';

const TITLES: Record<BrandIconName, string> = {
  jim: 'جيم', bibo: 'بيبو', answer: 'جاوب', swap: 'بادل', reverse: 'اعكس', flip: 'اقلب', correct: 'صح', wrong: 'غلط',
  swapped: 'انزرف', win: 'فوز', loss: 'خسارة', draw: 'تعادل', challenge: 'تحدي', time: 'الوقت', points: 'النقاط', hide: 'خبّي', box: 'صندوق', 'box-open': 'صندوق فاضي',
};

export function BrandIcon({ name, full, size = '1.3em', label, className }: { name: BrandIconName; full?: boolean; size?: string | number; label?: string; className?: string }) {
  return (
    <img
      src={url(full ? name : `${name}-mini`)}
      alt={label ?? ''}
      aria-hidden={label ? undefined : true}
      title={label ?? undefined}
      draggable={false}
      className={cn('inline-block shrink-0 align-[-0.3em] select-none', className)}
      style={{ width: size, height: size }}
      data-icon={TITLES[name]}
    />
  );
}

/** The emoji the game used before, and the icon that replaces each one in text. */
const EMOJI: [RegExp, BrandIconName | ((after: string) => BrandIconName)][] = [
  [/✅|✔️/, (after) => (/^\s*(كتبت 1 )?جاوب/.test(after) ? 'answer' : 'correct')],
  [/❌/, 'wrong'],
  [/🔄/, 'swap'],
  [/🔀/, 'flip'],
  [/↩️/, 'reverse'],
  [/⏱️|⏱|⏳|⌛/, 'time'],
  [/🏆/, 'win'],
  [/💀/, 'loss'],
  [/🤝/, 'draw'],
  [/😵/, 'swapped'],
  [/⚔️/, 'challenge'],
  [/📦/, 'box'],
  [/📭/, 'box-open'],
  [/🔑/, 'hide'],
];
const ANY = new RegExp(EMOJI.map(([r]) => r.source).join('|'), 'gu');

/**
 * Text with the game's icons in place of those emoji: for wording that is built as strings (result lines,
 * how-to tables, outcome labels). Plain text without any of them comes back unchanged.
 */
export function iconize(text: string, size?: string): ReactNode {
  if (!ANY.test(text)) return text;
  ANY.lastIndex = 0;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(ANY)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    const after = text.slice(i + m[0].length);
    const hit = EMOJI.find(([r]) => new RegExp(`^(?:${r.source})$`, 'u').test(m[0]))!;
    const name = typeof hit[1] === 'function' ? hit[1](after) : hit[1];
    out.push(<BrandIcon key={i} name={name} size={size} />);
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <Fragment>{out}</Fragment>;
}
