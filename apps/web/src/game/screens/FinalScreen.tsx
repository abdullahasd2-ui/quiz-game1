import type { RoomView } from '@quiz/shared';
import { Kbd } from '@/lib/hotkeys';
import { BrandIcon } from '@/brand/BrandIcon';
import { cn } from '@/lib/utils';
import { Confetti } from '../fx/Confetti';
import { TEAM_TEXT, teamName } from '../ui';
import { CosmeticName, cosmeticsOf } from '../economy/cosmetics';

export function FinalScreen({ view, onPlayAgain }: { view: RoomView; onPlayAgain: () => void }) {
  const [s0, s1] = [view.teams[0]?.score ?? 0, view.teams[1]?.score ?? 0];
  const winner = s0 === s1 ? null : s0 > s1 ? 0 : 1;
  return (
    <div className="animate-fade-up px-4 py-9 text-center">
      {winner !== null && <Confetti big />}
      <div className="mb-3 animate-trophy text-7xl"><BrandIcon name={winner === null ? 'draw' : 'win'} full size="1.4em" /></div>
      <div className="mb-1 text-[26px] font-black text-q-gold">{winner === null ? 'تعادل!' : `${teamName(view, winner)} الفائز!`}</div>
      <div className="mb-6 text-[13px] text-white/70">{winner === null ? 'نفس النقاط بالضبط' : `بفارق ${Math.abs(s0 - s1)} نقطة`}</div>
      <div className="mb-6 grid grid-cols-2 gap-3">
        {([0, 1] as const).map((t) => (
          <div key={t} className={cn('rounded-2xl bg-q-panel p-4', winner === t && 'ring-2 ring-q-gold')}>
            <div className="mb-1 truncate text-xs text-white/70">
              {winner !== null && <BrandIcon name={winner === t ? 'win' : 'loss'} size="1.6em" className="me-1" />}
              <CosmeticName name={teamName(view, t)} cosmetics={cosmeticsOf(view.teams[t])} />
            </div>
            <div className={cn('text-[38px] font-black tabular-nums', TEAM_TEXT[t])}>{t === 0 ? s0 : s1}</div>
          </div>
        ))}
      </div>
      <button type="button" data-hotkey="go" className="q-btn-gold" onClick={onPlayAgain}>
        <BrandIcon name="swap" /> العب مرة ثانية
        <Kbd k="Enter" />
      </button>
    </div>
  );
}
