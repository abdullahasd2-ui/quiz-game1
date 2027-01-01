import { useState } from 'react';
import { toast } from 'sonner';
import { BrandIcon } from '@/brand/BrandIcon';
import { cn } from '@/lib/utils';
import {
  CONFIRM_PRICE,
  EXTRA_GAME_ID,
  TRIPLE_UNLOCK_ID,
  fmt,
  useEconomy,
  useEconomyAction,
  type CatalogItem,
  type CosmeticSlot,
  type Economy,
} from './economy';
import { ConfirmBuy, EconomyError, EconomyLoading, EconomyStrip, GamesPips, GuestBanner, ItemPreview, PageHead, PointsRules, Price, SectionHead } from './parts';

/** «المتجر»: daily reward, challenges, extra games, the triple unlock, and cosmetics. */
export function StoreScreen() {
  const { data: eco, isLoading, isError, refetch } = useEconomy();
  if (isLoading) return <EconomyLoading />;
  if (isError || !eco) return <EconomyError onRetry={() => void refetch()} />;
  return <Store eco={eco} />;
}

function Store({ eco }: { eco: Economy }) {
  const action = useEconomyAction();
  const [confirm, setConfirm] = useState<CatalogItem | null>(null);
  const busy = action.isPending;
  const guest = !eco.signedIn;
  const extra = eco.catalog.find((i) => i.id === EXTRA_GAME_ID)!;
  const triple = eco.catalog.find((i) => i.id === TRIPLE_UNLOCK_ID)!;
  const cosmetics = eco.catalog.filter((i) => i.slot !== null);
  const outOfGames = eco.gamesToday.totalRemaining <= 0;

  const needAccount = () => toast.error('سجّل بـGoogle عشان تنحفظ نقاطك ومشترياتك');
  const buy = (item: CatalogItem) => {
    if (guest) return needAccount();
    if (eco.balance < item.price) return toast.error(`رصيدك ما يكفي — ينقصك ${fmt(item.price - eco.balance)} نقطة`);
    if (item.price >= CONFIRM_PRICE) return setConfirm(item);
    action.mutate({ path: '/api/economy/buy', body: { itemId: item.id }, success: `اشتريت «${item.title}»` });
  };
  const confirmBuy = () => {
    if (!confirm) return;
    action.mutate(
      { path: '/api/economy/buy', body: { itemId: confirm.id }, success: confirm.id === TRIPLE_UNLOCK_ID ? 'انفتح طور «جاوب أو بادل أو اعكس»!' : `اشتريت «${confirm.title}»` },
      { onSuccess: () => setConfirm(null) },
    );
  };
  const equip = (item: CatalogItem, on: boolean) => {
    if (guest) return needAccount();
    action.mutate({
      path: '/api/economy/equip',
      // Echo the server's own slot word when it sent one; otherwise our normalised slot.
      body: { slot: item.kind || item.slot, itemId: on ? item.id : null },
      success: on ? `جهّزت «${item.title}»` : `شلت «${item.title}»`,
    });
  };

  return (
    <div className="animate-fade-up">
      <PageHead icon="gift" title="المتجر" sub="اكسب نقاط من اللعب والتحديات، واصرفها على ألعاب زيادة وأطوار وتجميليات تليق بفريقك." />

      <EconomyStrip eco={eco} className="mb-4" />
      <div className="mb-5 flex items-center justify-center gap-2 text-[12px] font-bold text-white/55">
        ألعابك المجانية اليوم <GamesPips eco={eco} />
      </div>

      {guest && (
        <div className="mb-6">
          <GuestBanner />
        </div>
      )}

      {outOfGames && (
        <div className="mb-6 flex items-center gap-3 rounded-3xl border border-q-red/40 bg-q-red/10 p-4">
          <BrandIcon name="lock" full size="2.6rem" />
          <div className="min-w-0 flex-1">
            <p className="font-black">خلصت ألعابك اليوم</p>
            <p className="text-[12px] leading-relaxed text-white/65">ألعابك المجانية ترجع بكرا — أو اشترِ لعبة إضافية وكمل اللعب الحين.</p>
          </div>
          <button type="button" disabled={busy} onClick={() => buy(extra)} className="q-btn-gold !w-auto shrink-0 px-4 py-2.5 text-sm">
            لعبة بـ<Price amount={extra.price} />
          </button>
        </div>
      )}

      <PointsRules />
      <DailyReward eco={eco} busy={busy} guest={guest} onNeedAccount={needAccount} />
      <Challenges eco={eco} busy={busy} guest={guest} onNeedAccount={needAccount} />

      <section className="mb-7">
        <SectionHead icon="game" title="ألعاب وأطوار" sub="اللي يغيّر لعبك فعلاً" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="q-card q-spot flex flex-col items-center p-4 text-center">
            <ItemPreview item={extra} />
            <h3 className="q-display mt-1 text-[24px] leading-tight">{extra.title}</h3>
            <p className="mt-0.5 flex-1 text-[12.5px] leading-relaxed text-white/60">{extra.desc || 'لعبة زيادة فوق ألعابك المجانية اليوم'}</p>
            {eco.extraGames > 0 && <p className="mt-1.5 rounded-full bg-q-gold/15 px-2.5 py-0.5 text-[11px] font-black text-q-gold">عندك {fmt(eco.extraGames)} لعبة إضافية</p>}
            <BuyButton item={extra} eco={eco} busy={busy} guest={guest} onBuy={() => buy(extra)} label="اشترِ لعبة" />
          </div>

          <div className={cn('q-card q-spot relative flex flex-col items-center overflow-hidden p-4 text-center', eco.tripleUnlocked && 'ring-2 ring-q-gold/70')}>
            <span aria-hidden className="pointer-events-none absolute -top-14 start-1/2 size-44 -translate-x-1/2 rounded-full bg-q-gold/18 blur-3xl" />
            <span className="relative flex items-center gap-1.5">
              {(['answer', 'swap', 'reverse'] as const).map((n, i) => (
                <span key={n} className="grid size-11 place-items-center rounded-full bg-white/8 motion-safe:animate-float-y" style={{ animationDelay: `${i * 0.35}s` }}>
                  <BrandIcon name={n} full size="2rem" />
                </span>
              ))}
              {!eco.tripleUnlocked && (
                <span className="absolute -end-3 -top-2 grid size-8 place-items-center rounded-full bg-q-gold shadow-lg">
                  <BrandIcon name="lock" size="1.35rem" />
                </span>
              )}
            </span>
            <h3 className="q-display relative mt-2 text-[24px] leading-tight">جاوب أو بادل أو اعكس</h3>
            <p className="relative mt-0.5 flex-1 text-[12.5px] leading-relaxed text-white/60">
              {triple.desc || 'ثلاث خيارات في كل جولة: جاوب، بادل جواب الخصم، أو اعكس نتيجته عليه.'}
            </p>
            {eco.tripleUnlocked ? (
              <p className="relative mt-3 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-q-green/15 text-[15px] font-black text-q-green">
                <BrandIcon name="unlock" /> الطور مفتوح لك — العبه من الرئيسية
              </p>
            ) : (
              <BuyButton item={triple} eco={eco} busy={busy} guest={guest} onBuy={() => buy(triple)} label="افتح الطور" />
            )}
          </div>
        </div>
      </section>

      {cosmetics.length > 0 && (
        <section className="mb-7">
          <SectionHead icon="sparkle" title="تجميليات" sub="إطارات وألوان اسم وشعارات تظهر مع اسم فريقك في اللعبة" />
          {(
            [
              ['frame', 'إطارات', 'jim'],
              ['nameColor', 'ألوان الاسم', 'tag'],
              ['teamBadge', 'شعارات الفريق', 'crown'],
            ] as [CosmeticSlot, string, 'jim' | 'tag' | 'crown'][]
          ).map(([slot, title, icon]) => {
            const items = cosmetics.filter((i) => i.slot === slot);
            if (items.length === 0) return null;
            return (
              <div key={slot} className="mb-5">
                <h3 className="mb-2.5 flex items-center gap-1.5 text-[15px] font-black text-white/85">
                  <BrandIcon name={icon} size="1.5em" /> {title}
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {items.map((item) => (
                    <CosmeticCard key={item.id} item={item} eco={eco} busy={busy} guest={guest} onBuy={() => buy(item)} onEquip={(on) => equip(item, on)} />
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      <ConfirmBuy item={confirm} balance={eco.balance} busy={busy} onConfirm={confirmBuy} onClose={() => setConfirm(null)} />
    </div>
  );
}

function BuyButton({ item, eco, busy, guest, onBuy, label }: { item: CatalogItem; eco: Economy; busy: boolean; guest: boolean; onBuy: () => void; label: string }) {
  const afford = eco.balance >= item.price;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={onBuy}
      className={cn('relative mt-3 flex min-h-12 w-full items-center justify-center gap-2 text-[15px]', afford || guest ? 'q-btn-gold q-shine' : 'rounded-xl border border-q-line bg-white/5 font-black text-white/55')}
    >
      {guest ? (
        <>
          <BrandIcon name="lock" /> سجّل بـGoogle أول
        </>
      ) : afford ? (
        <>
          {label} بـ<Price amount={item.price} />
        </>
      ) : (
        <>
          ينقصك <Price amount={item.price - eco.balance} />
        </>
      )}
    </button>
  );
}

function CosmeticCard({ item, eco, busy, guest, onBuy, onEquip }: { item: CatalogItem; eco: Economy; busy: boolean; guest: boolean; onBuy: () => void; onEquip: (on: boolean) => void }) {
  const owned = eco.cosmetics.owned.includes(item.id);
  const equipped = item.slot !== null && eco.cosmetics.equipped[item.slot] === item.id;
  return (
    <div className={cn('q-card q-spot relative flex flex-col items-center p-3.5 text-center', equipped && 'ring-2 ring-q-gold')}>
      {equipped && (
        <span className="absolute top-2.5 start-2.5 flex items-center gap-1 rounded-full bg-q-gold px-2 py-0.5 text-[10px] font-black text-black">
          <BrandIcon name="check" /> مجهّز
        </span>
      )}
      <div className="flex min-h-16 items-center justify-center">
        <ItemPreview item={item} />
      </div>
      <h4 className="mt-1.5 text-[14px] leading-tight font-black">{item.title}</h4>
      {item.desc && <p className="mt-0.5 flex-1 text-[11.5px] leading-relaxed text-white/55">{item.desc}</p>}
      {owned ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => onEquip(!equipped)}
          aria-pressed={equipped}
          className={cn('mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl text-sm font-black transition-all active:scale-[0.98]', equipped ? 'border border-q-red/40 bg-q-red/10 text-q-red' : 'bg-linear-to-l from-q-cyan to-q-purple text-white shadow-[0_6px_20px_-6px_rgba(168,85,247,0.55)]')}
        >
          <BrandIcon name={equipped ? 'close' : 'check'} /> {equipped ? 'إلغاء التجهيز' : 'تجهيز'}
        </button>
      ) : (
        <BuyButton item={item} eco={eco} busy={busy} guest={guest} onBuy={onBuy} label="شراء" />
      )}
    </div>
  );
}

function DailyReward({ eco, busy, guest, onNeedAccount }: { eco: Economy; busy: boolean; guest: boolean; onNeedAccount: () => void }) {
  const action = useEconomyAction();
  const { dailyReward, streak } = eco;
  return (
    <section className="mb-7">
      <SectionHead icon="gift" title="المكافأة اليومية" sub="ادخل كل يوم وكبّر سلسلتك" />
      <div className="q-glass relative overflow-hidden p-4">
        <div aria-hidden className="pointer-events-none absolute -top-16 -end-10 size-48 rounded-full bg-q-orange/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-4">
          <span className={cn('relative grid size-20 shrink-0 place-items-center rounded-3xl bg-black/25', dailyReward.available && 'motion-safe:animate-float-y')}>
            <BrandIcon name="gift" full size="3.6rem" />
            {dailyReward.available && <span aria-hidden className="absolute inset-0 rounded-3xl motion-safe:animate-fx-ring" />}
          </span>
          <div className="min-w-40 flex-1">
            <p className="q-display text-[28px] leading-tight">
              {dailyReward.available ? (
                <>
                  مكافأتك جاهزة: <span className="text-q-gold">+{fmt(dailyReward.amount)}</span> نقطة
                </>
              ) : (
                'استلمت مكافأة اليوم'
              )}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] font-bold text-white/60">
              <span className="inline-flex items-center gap-0.5" aria-hidden>
                {Array.from({ length: Math.min(Math.max(streak, 1), 7) }, (_, i) => (
                  <BrandIcon key={i} name="streak" size="1.3em" className={i < streak ? undefined : 'opacity-25 grayscale'} />
                ))}
              </span>
              {streak > 0 ? `سلسلتك ${fmt(streak)} ${streak === 1 ? 'يوم' : 'أيام'} ورا بعض` : 'ابدأ سلسلتك اليوم'}
              {!dailyReward.available && ' — ارجع بكرا لمكافأة جديدة'}
            </p>
          </div>
          {dailyReward.available ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => (guest ? onNeedAccount() : action.mutate({ path: '/api/economy/claim-daily', success: `استلمت مكافأتك اليومية +${fmt(dailyReward.amount)} نقطة` }))}
              className="q-btn-gold q-shine !w-auto min-h-13 shrink-0 px-6 text-base max-sm:w-full"
            >
              <BrandIcon name="gift" /> استلم +{fmt(dailyReward.amount)}
            </button>
          ) : (
            <span className="flex min-h-13 shrink-0 items-center gap-1.5 rounded-xl bg-q-green/15 px-5 font-black text-q-green max-sm:w-full max-sm:justify-center">
              <BrandIcon name="check" /> تم الاستلام
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

function Challenges({ eco, busy, guest, onNeedAccount }: { eco: Economy; busy: boolean; guest: boolean; onNeedAccount: () => void }) {
  const action = useEconomyAction();
  if (eco.challenges.length === 0) return null;
  return (
    <section className="mb-7">
      <SectionHead icon="target" title="تحديات اليوم" sub="خلّصها واستلم نقاطها" />
      <ul className="grid gap-3">
        {eco.challenges.map((c) => {
          const pct = c.target > 0 ? Math.min(100, (c.progress / c.target) * 100) : 0;
          const claimable = c.complete && !c.claimed;
          return (
            <li key={c.id} className={cn('q-card flex items-center gap-3.5 p-4', claimable && 'ring-2 ring-q-gold/80')}>
              <span className={cn('grid size-14 shrink-0 place-items-center rounded-2xl', c.claimed ? 'bg-q-green/15' : claimable ? 'bg-q-gold/18' : 'bg-white/6')}>
                <BrandIcon name={c.claimed ? 'correct' : 'target'} full size="2.5rem" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <h3 className="text-[15px] font-black">{c.title}</h3>
                  <span className="text-[12px] font-black text-q-gold">
                    +<Price amount={c.reward} />
                  </span>
                </div>
                {c.desc && <p className="text-[12px] leading-relaxed text-white/55">{c.desc}</p>}
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/8" role="progressbar" aria-valuenow={c.progress} aria-valuemin={0} aria-valuemax={c.target} aria-label={c.title}>
                    <div className={cn('h-full rounded-full transition-[width] duration-700', c.claimed ? 'bg-q-green' : 'bg-linear-to-l from-q-orange to-q-gold')} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="shrink-0 text-[12px] font-black text-white/60 tabular-nums">
                    {fmt(Math.min(c.progress, c.target))}/{fmt(c.target)}
                  </span>
                </div>
              </div>
              {c.claimed ? (
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-q-green/15 px-3 py-1.5 text-[12px] font-black text-q-green">
                  <BrandIcon name="check" /> استلمتها
                </span>
              ) : claimable ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => (guest ? onNeedAccount() : action.mutate({ path: '/api/economy/claim-challenge', body: { challengeId: c.id }, success: `استلمت +${fmt(c.reward)} نقطة من «${c.title}»` }))}
                  className="q-btn-gold q-shine !w-auto min-h-12 shrink-0 px-5 text-sm"
                >
                  استلم
                </button>
              ) : (
                <span className="shrink-0 rounded-full bg-white/6 px-3 py-1.5 text-[12px] font-black text-white/45">لسا</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
