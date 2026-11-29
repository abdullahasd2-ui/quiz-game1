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
  | 'win' | 'loss' | 'draw' | 'challenge' | 'time' | 'points' | 'hide';

const TITLES: Record<BrandIconName, string> = {
  jim: 'جيم', bibo: 'بيبو', answer: 'جاوب', swap: 'بادل', reverse: 'اعكس', flip: 'اقلب', correct: 'صح', wrong: 'غلط',
  swapped: 'انزرف', win: 'فوز', loss: 'خسارة', draw: 'تعادل', challenge: 'تحدي', time: 'الوقت', points: 'النقاط', hide: 'خبّي',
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
