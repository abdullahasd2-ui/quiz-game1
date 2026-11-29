import { Fragment, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { ICON_TITLES, type BrandIconName } from './names';

/**
 * The game's own icons («ج و ب», Kufi letters ج and ب and their square dots), drawn by scripts/brand/kufi_icons.py.
 * Every icon has a full drawing (face, keyline, halo) and a "-mini" form (thicker, no face) for buttons and chips.
 * Sized in em so it follows the surrounding text size; `full` picks the full drawing for large places.
 */
const files = import.meta.glob('./icons/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const url = (n: string) => files[`./icons/${n}.svg`];

export type { BrandIconName };
const TITLES = ICON_TITLES;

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
  [/🕘/, 'clock'],
  [/🏆/, 'win'],
  [/💀/, 'loss'],
  [/🤝/, 'draw'],
  [/😵/, 'swapped'],
  [/⚔️/, 'challenge'],
  [/📦/, 'box'],
  [/📭/, 'box-open'],
  [/🔑/, 'hide'],
  [/🔥/, 'streak'],
  [/⚡|☄️/, 'bolt'],
  [/👥|🙌/, 'players'],
  [/🙋|👋/, 'solo'],
  [/🎙️|🎙/, 'mic'],
  [/✍️/, 'write'],
  [/📖|🎓/, 'guide'],
  [/🎯/, 'target'],
  [/🔒/, 'lock'],
  [/🔓/, 'unlock'],
  [/👑/, 'crown'],
  [/🎮|🎲/, 'game'],
  [/🔗/, 'link'],
  [/⛓️|⛓/, 'chain'],
  [/📺|🖥️/, 'tv'],
  [/📱/, 'phone'],
  [/🗂️|📋/, 'cats'],
  [/💡/, 'hint'],
  [/🗳️/, 'vote'],
  [/🎬/, 'video'],
  [/🔁/, 'again'],
  [/⭐|★|☆/, 'star'],
  [/✨/, 'sparkle'],
  [/🚀/, 'start'],
  [/🏁/, 'finish'],
  [/📊|📈/, 'stats'],
  [/🥇|🏅/, 'first'],
  [/🥈/, 'second'],
  [/🥉/, 'third'],
  [/📡|🔴/, 'live'],
  [/🟢/, 'check'],
  [/🚫|📵/, 'none'],
  [/💥|💣/, 'hit'],
  [/❤️/, 'heart'],
  [/🏰/, 'castle'],
  [/👀/, 'search'],
  [/🧪/, 'test'],
  [/🚪/, 'exit'],
  [/🔊/, 'sound'],
  [/🔇/, 'mute'],
  [/🏠|🛋️/, 'home'],
  [/⬇️/, 'download'],
  [/💬|📨/, 'chat'],
  [/📷/, 'camera'],
  [/🏷️/, 'tag'],
  [/⛶|🗗/, 'fullscreen'],
  [/❓|🤔/, 'question'],
  [/⚠️/, 'warning'],
  [/🛠️|🧰|⚙️/, 'settings'],
  [/🎁/, 'gift'],
  [/🎉/, 'party'],
  [/💸/, 'steal'],
  [/🎭/, 'faces'],
  [/🦁/, 'team-blue'],
  [/🐯/, 'team-red'],
  [/✓/, 'check'],
  [/🟡/, 'target'],
  [/✕|✖️|✖/, 'close'],
  [/🤫|😅/, 'secret'],
  // Category icons: what admins typed for each category, drawn in the game's style.
  [/⚽/, 'cat-football'],
  [/🌍|🌎|🌏|🗺️|🧭/, 'cat-globe'],
  [/🏺|🏛️/, 'cat-history'],
  [/🚗|🚙|🏎️|🚘/, 'cat-car'],
  [/🚩|🏳️|🎌/, 'cat-flag'],
  [/🖼️|🔍|📸/, 'cat-picture'],
  [/🔎/, 'cat-zoom'],
  [/👜|🛍️/, 'cat-brand'],
  [/🧩|👕/, 'cat-career'],
  [/🕌|☪️|📿/, 'cat-mosque'],
  [/📜/, 'cat-scroll'],
  [/🔤|🔠|🅰️/, 'cat-letters'],
  [/🔬|🧬|⚗️|⚛️/, 'cat-science'],
  [/🪐|🌌|🌙|🛰️/, 'cat-space'],
  [/🍔|🍕|🍽️|🍲|🍛|🥘|🍳/, 'cat-food'],
  [/🐪|🐫|🐾|🐎|🐶|🐱/, 'cat-camel'],
  [/🎵|🎶|🎤|🎧/, 'cat-music'],
  [/📚|📕|📗|📘/, 'cat-books'],
  [/🌴|🌵/, 'cat-palm'],
  [/🔢|➕|🧮|📐/, 'cat-math'],
  [/🎨|🖌️/, 'cat-art'],
  [/💻|⌨️|🤖/, 'cat-tech'],
  [/⚕️|🏥|💊|🩺|🫀/, 'cat-health'],
  [/🦅|🦜|🐦/, 'cat-falcon'],
  [/🌟|🤩/, 'cat-people'],
  [/🏀|🏐|🎾|🏈|⛹️|🏟️/, 'cat-sport'],
  [/🎥|📽️|🎞️/, 'video'],
];
const TOKEN = 'k:[a-z][a-z0-9-]*';
const ANY = new RegExp([TOKEN, ...EMOJI.map(([r]) => r.source)].join('|'), 'gu');

/** The icon for one of the old emoji, or null. */
export function iconFor(emoji: string, after = ''): BrandIconName | null {
  if (emoji.startsWith('k:')) return emoji.slice(2) in ICON_TITLES ? (emoji.slice(2) as BrandIconName) : null;
  const hit = EMOJI.find(([r]) => new RegExp(`^(?:${r.source})$`, 'u').test(emoji));
  return hit ? (typeof hit[1] === 'function' ? hit[1](after) : hit[1]) : null;
}

/**
 * Text with the game's icons in place of those emoji: for wording that is built as strings (result lines,
 * how-to tables, outcome labels). Plain text without any of them comes back unchanged.
 */
export function iconize(text: ReactNode, size?: string): ReactNode {
  if (typeof text !== 'string' || !ANY.test(text)) return text;
  ANY.lastIndex = 0;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(ANY)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    const after = text.slice(i + m[0].length);
    const name = iconFor(m[0], after);
    out.push(name ? <BrandIcon key={i} name={name} size={size} /> : m[0]);
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <Fragment>{out}</Fragment>;
}

/** Icons an admin can give a category (stored as «k:<name>», which fits the 16-character icon column). */
export const CATEGORY_ICONS = (Object.keys(ICON_TITLES) as BrandIconName[]).filter((n) => n.startsWith('cat-')).concat(
  ['hint', 'game', 'video', 'question', 'star', 'crown', 'castle', 'heart', 'phone', 'tv', 'stats', 'target', 'guide', 'faces', 'time', 'win', 'jim', 'bibo'],
);
