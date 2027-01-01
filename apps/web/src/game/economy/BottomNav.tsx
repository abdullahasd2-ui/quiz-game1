import { BrandIcon, type BrandIconName } from '@/brand/BrandIcon';
import { cn } from '@/lib/utils';
import { useEconomy } from './economy';

export type MainTab = 'play' | 'store' | 'account';

const TABS: { id: MainTab; label: string; icon: BrandIconName }[] = [
  { id: 'play', label: 'اللعب', icon: 'game' },
  { id: 'store', label: 'المتجر', icon: 'gift' },
  { id: 'account', label: 'حسابي', icon: 'solo' },
];

/**
 * The big bottom bar: اللعب / المتجر / حسابي. Shown on the home, store and account screens only —
 * GamePage hides it in the lobby and during a game so it never sits under a thumb that is playing.
 * Touch targets are a full third of the screen wide and 72px tall, above the safe area.
 */
export function BottomNav({ tab, onTab }: { tab: MainTab; onTab: (t: MainTab) => void }) {
  const { data: eco } = useEconomy();
  const waiting = eco ? (eco.dailyReward.available ? 1 : 0) + eco.challenges.filter((c) => c.complete && !c.claimed).length : 0;
  const outOfGames = eco !== undefined && eco.gamesToday.totalRemaining <= 0;

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-q-panel/85 backdrop-blur-xl"
      style={{
        paddingBottom: 'var(--sab)',
        paddingInlineStart: 'var(--sal)',
        paddingInlineEnd: 'var(--sar)',
        boxShadow: '0 -18px 44px -18px rgba(0,0,0,0.9), inset 0 1px 0 rgba(247,201,72,0.18)',
      }}
    >
      <div className="mx-auto grid max-w-[640px] grid-cols-3 px-2 pt-1.5 pb-1">
        {TABS.map(({ id, label, icon }) => {
          const active = tab === id;
          const badge = id === 'store' ? waiting : 0;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTab(id)}
              aria-current={active ? 'page' : undefined}
              aria-label={badge > 0 ? `${label} — عندك ${badge} مكافآت جاهزة` : label}
              className={cn(
                'relative flex min-h-[72px] flex-col items-center justify-center gap-0.5 rounded-3xl px-2 py-1.5 transition-all duration-200',
                active ? 'bg-linear-to-b from-q-gold/22 to-q-gold/6 text-white shadow-[inset_0_0_0_1px_rgba(247,201,72,0.45),0_10px_28px_-12px_rgba(247,201,72,0.7)]' : 'text-white/55 hover:bg-white/5 hover:text-white',
              )}
            >
              <span className={cn('relative leading-none transition-transform duration-200', active ? '-translate-y-0.5 scale-110' : 'opacity-80')}>
                <BrandIcon name={icon} full size="2.6rem" />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -end-3 grid min-h-6 min-w-6 place-items-center rounded-full bg-q-red px-1 text-[12px] font-black text-white shadow-[0_0_14px_rgba(231,76,60,0.9)] motion-safe:animate-fx-bump">
                    {badge}
                  </span>
                )}
                {id === 'play' && outOfGames && <span className="absolute -top-1 -end-2 size-3.5 rounded-full bg-q-red shadow-[0_0_10px_rgba(231,76,60,0.9)]" aria-hidden />}
              </span>
              <span className={cn('text-[15px] leading-tight', active ? 'font-black text-q-gold' : 'font-bold')}>{label}</span>
              <span aria-hidden className={cn('h-1 rounded-full transition-all duration-200', active ? 'w-8 bg-q-gold' : 'w-1 bg-transparent')} />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
