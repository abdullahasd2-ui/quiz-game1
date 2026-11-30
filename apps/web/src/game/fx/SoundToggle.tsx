import { iconize } from '@/brand/BrandIcon';
import { play, setSoundEnabled, useSoundEnabled } from './sound';

/** Mutes the game's sound effects (there is no background music). Remembered on the device. */
export function SoundToggle() {
  const on = useSoundEnabled();
  return (
    <button
      type="button"
      aria-label={on ? 'كتم الأصوات' : 'تشغيل الأصوات'}
      aria-pressed={!on}
      data-silent
      data-hotkey="mute"
      title={on ? 'كتم الأصوات (M)' : 'تشغيل الأصوات (M)'}
      onClick={() => {
        setSoundEnabled(!on);
        if (!on) play('pop');
      }}
      className="fixed top-[calc(var(--sat)+0.625rem)] right-[calc(var(--sar)+0.625rem)] z-40 grid size-9 place-items-center rounded-full border border-q-line bg-q-panel text-base text-white/70"
    >
      {iconize(on ? '🔊' : '🔇')}
    </button>
  );
}
