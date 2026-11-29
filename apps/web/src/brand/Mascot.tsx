import { cn } from '@/lib/utils';
import './brand.css';

/** «بدّول»: the game's character — the split tile (gold «جاوب» half, cyan «بادل» half) with a face. Drawn in
 *  «حروف بادل» (scripts/brand/glyphs_def.py → mascot()); each mood is its own glyph. */
const MOOD = { happy: '', dizzy: '\u{1F635}', sweat: '\u{1F605}', think: '\u{1F914}', shush: '\u{1F92B}' } as const;
export type Mood = keyof typeof MOOD;

export function Mascot({ mood = 'happy', className, label }: { mood?: Mood; className?: string; label?: string }) {
  return (
    <span className={cn('badel-mascot', `badel-mascot-${mood}`, className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {MOOD[mood]}
    </span>
  );
}

/** The brand mark: the split tile with the two swap arrows. */
export function BrandTile({ className }: { className?: string }) {
  return (
    <span className={cn('badel-tile', className)} aria-hidden>
      {''}
    </span>
  );
}
