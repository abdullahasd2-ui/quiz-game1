import type { ReactNode } from 'react';
import { BrandIcon, type BrandIconName } from '@/brand/BrandIcon';
import { isNative } from '@/lib/links';
import { cn } from '@/lib/utils';
import { GoogleButton, usePlayerAuth } from '../PlayerAuth';
import { Modal } from '../ui';
import { BadgeMark, colorOf, frameStyle, nameStyle } from './cosmetics';
import { fmt, reasonLabel, txDate, type CatalogItem, type Economy } from './economy';

/** Balance + today's games at a glance — the strip on the home screen and the head of store/account. */
export function EconomyStrip({ eco, onOpenStore, className }: { eco: Economy; onOpenStore?: () => void; className?: string }) {
  const { gamesToday, balance, extraGames, dailyReward } = eco;
  const out = gamesToday.totalRemaining <= 0;
  const body = (
    <>
      <span className="flex items-center gap-2.5">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-q-gold/15 shadow-[0_0_24px_-6px_rgba(247,201,72,0.8)]">
          <BrandIcon name="points" full size="2.1rem" />
        </span>
        <span className="text-start leading-tight">
          <span className="q-display block text-[26px] leading-none text-q-gold tabular-nums">{fmt(balance)}</span>
          <span className="block text-[11px] font-bold text-white/55">نقطة في رصيدك</span>
        </span>
      </span>
      <span aria-hidden className="h-10 w-px bg-white/10" />
      <span className="flex items-center gap-2.5">
        <span className={cn('grid size-12 shrink-0 place-items-center rounded-2xl', out ? 'bg-q-red/15' : 'bg-q-cyan/15')}>
          <BrandIcon name="game" full size="2.1rem" />
        </span>
        <span className="text-start leading-tight">
          <span className={cn('q-display block text-[26px] leading-none tabular-nums', out ? 'text-q-red' : 'text-q-cyan')}>
            {fmt(gamesToday.totalRemaining)}
            <span className="text-[15px] text-white/45"> / {fmt(gamesToday.freeLimit + extraGames)}</span>
          </span>
          <span className="block text-[11px] font-bold text-white/55">{out ? 'خلصت ألعابك اليوم' : 'لعبة باقية اليوم'}</span>
        </span>
      </span>
      {dailyReward.available && (
        <span className="absolute -top-2.5 start-4 flex items-center gap-1 rounded-full bg-linear-to-l from-q-orange to-q-gold px-2.5 py-0.5 text-[11px] font-black text-black shadow-lg">
          <BrandIcon name="gift" /> مكافأتك اليومية جاهزة
        </span>
      )}
    </>
  );
  const cls = cn('q-glass relative flex w-full items-center justify-center gap-4 px-4 py-3.5 sm:gap-6', className);
  return onOpenStore ? (
    <button type="button" onClick={onOpenStore} className={cn(cls, 'transition-transform hover:-translate-y-0.5')} aria-label="رصيدك وألعابك اليوم — افتح المتجر">
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Today's free games as pips, plus any bought extras. */
export function GamesPips({ eco }: { eco: Economy }) {
  const { freeLimit, freeRemaining } = eco.gamesToday;
  if (freeLimit <= 0) return null;
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`باقي ${freeRemaining} من ${freeLimit} ألعاب مجانية اليوم`}>
      {Array.from({ length: freeLimit }, (_, i) => (
        <span key={i} className={cn('size-2.5 rounded-[4px] transition-all', i < freeRemaining ? 'bg-q-cyan shadow-[0_0_8px_rgba(56,189,248,0.8)]' : 'bg-white/12')} />
      ))}
      {eco.extraGames > 0 && <span className="ms-1 text-[11px] font-black text-q-gold">+{fmt(eco.extraGames)} إضافية</span>}
    </span>
  );
}

/** Guests: points and purchases only stick to a Google account. */
export function GuestBanner() {
  const { googleEnabled, loading, signInWithGoogle } = usePlayerAuth();
  const native = isNative();
  return (
    <div className="q-glass relative overflow-hidden p-4 text-center">
      <div aria-hidden className="pointer-events-none absolute -top-10 start-1/2 size-40 -translate-x-1/2 rounded-full bg-q-gold/20 blur-3xl" />
      <div className="relative mx-auto mb-1 w-fit motion-safe:animate-float-y">
        <BrandIcon name="jim" full size="3.4rem" />
      </div>
      <p className="q-display relative text-[26px] leading-tight">سجّل بـGoogle عشان تنحفظ نقاطك</p>
      <p className="relative mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-white/65">
        أنت تلعب كضيف: ألعابك اليوم تنعدّ على جهازك، بس النقاط والمشتريات والتحديات ما تنحفظ إلا بحسابك.
      </p>
      <div className="relative mx-auto mt-3.5 max-w-xs">
        <GoogleButton onClick={signInWithGoogle} disabled={loading || native || !googleEnabled} />
      </div>
      {native ? (
        <p className="relative mt-2 text-[11px] text-white/50">تسجيل الدخول بـGoogle متاح على الموقع حالياً.</p>
      ) : (
        !loading && !googleEnabled && <p className="relative mt-2 text-[11px] text-white/50">تسجيل الدخول بـGoogle غير مفعّل بعد.</p>
      )}
    </div>
  );
}

export function SectionHead({ icon, title, sub }: { icon: BrandIconName; title: string; sub?: string }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/5">
        <BrandIcon name={icon} full size="1.9rem" />
      </span>
      <span className="min-w-0">
        <h2 className="q-display text-[26px] leading-none">{title}</h2>
        {sub && <span className="mt-0.5 block text-[12px] font-bold text-white/50">{sub}</span>}
      </span>
    </div>
  );
}

/** A price in points, with the game's own points mark. */
export function Price({ amount, className }: { amount: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 font-black tabular-nums', className)}>
      <BrandIcon name="points" size="1.25em" /> {fmt(amount)}
    </span>
  );
}

/** How a catalog item looks before you own it: frame ring, coloured name, badge, or its icon. */
export function ItemPreview({ item, sampleName = 'اسمك' }: { item: CatalogItem; sampleName?: string }) {
  const color = colorOf(item.color ?? item.value ?? item.id);
  if (item.slot === 'frame') {
    return (
      <span className="grid size-16 place-items-center rounded-full bg-black/30" style={frameStyle(color ?? item.id)}>
        <BadgeMark value={item.icon ?? 'jim'} size="2.6rem" fallback="jim" />
      </span>
    );
  }
  if (item.slot === 'nameColor') {
    return (
      <span className="grid h-16 place-items-center px-2">
        <span className="q-display text-[26px] leading-none" style={nameStyle(color ?? item.id)}>
          {sampleName}
        </span>
      </span>
    );
  }
  if (item.slot === 'teamBadge') {
    return (
      <span className="grid size-16 place-items-center rounded-2xl bg-black/30">
        <BadgeMark value={item.icon ?? item.id} size="2.6rem" fallback="star" />
      </span>
    );
  }
  return (
    <span className="grid size-16 place-items-center">
      <BadgeMark value={item.icon ?? item.id} size="3.2rem" fallback="gift" />
    </span>
  );
}

/** Confirmation for a big purchase: what, how much, and what is left after. */
export function ConfirmBuy({
  item,
  balance,
  busy,
  onConfirm,
  onClose,
}: {
  item: CatalogItem | null;
  balance: number;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={item !== null} onClose={onClose} className="font-sans text-white">
      {item && (
        <>
          <div className="mb-2 flex justify-center">
            <ItemPreview item={item} />
          </div>
          <h2 className="q-display text-[28px] leading-tight">{item.title}</h2>
          {item.desc && <p className="mt-1 text-[13px] leading-relaxed text-white/60">{item.desc}</p>}
          <div className="mx-auto mt-4 grid max-w-xs grid-cols-3 items-center gap-2 rounded-2xl bg-black/25 px-3 py-2.5 text-center">
            <span>
              <span className="block text-[10px] font-bold text-white/45">رصيدك</span>
              <b className="tabular-nums">{fmt(balance)}</b>
            </span>
            <span className="font-black text-q-red tabular-nums">−{fmt(item.price)}</span>
            <span>
              <span className="block text-[10px] font-bold text-white/45">يبقى لك</span>
              <b className="text-q-gold tabular-nums">{fmt(balance - item.price)}</b>
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <button type="button" className="q-btn-gold q-shine" disabled={busy} onClick={onConfirm}>
              <BrandIcon name="points" /> {busy ? 'جاري الشراء...' : `اشترِ بـ${fmt(item.price)} نقطة`}
            </button>
            <button type="button" className="q-btn-tv" disabled={busy} onClick={onClose}>
              إلغاء
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

export function EconomyLoading() {
  return (
    <div className="animate-fade-up space-y-4 pt-6" aria-busy="true" aria-label="جاري تحميل رصيدك">
      <div className="q-glass h-24 animate-pulse" />
      <div className="q-card h-36 animate-pulse" />
      <div className="grid grid-cols-2 gap-3">
        <div className="q-card h-44 animate-pulse" />
        <div className="q-card h-44 animate-pulse" />
      </div>
      <p className="text-center text-sm text-white/50">
        جاري تحميل رصيدك <span className="q-wait-dots"><span /><span /><span /></span>
      </p>
    </div>
  );
}

export function EconomyError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="q-glass animate-fade-up mt-8 p-6 text-center">
      <BrandIcon name="warning" full size="3.4rem" />
      <p className="q-display mt-2 text-[26px] leading-tight">ما قدرنا نجيب رصيدك</p>
      <p className="mx-auto mt-1 max-w-xs text-[13px] leading-relaxed text-white/60">تأكد من اتصالك وجرّب مرة ثانية — نقاطك محفوظة وما راحت عليك.</p>
      <button type="button" onClick={onRetry} className="q-btn-gold mx-auto mt-4 max-w-xs">
        <BrandIcon name="again" /> حاول مرة ثانية
      </button>
    </div>
  );
}

/** Points history: reason, date, signed delta, and the balance it left behind. */
export function TransactionList({ eco }: { eco: Economy }) {
  if (eco.transactions.length === 0)
    return (
      <div className="q-card p-5 text-center">
        <BrandIcon name="points" full size="2.8rem" />
        <p className="mt-1.5 text-sm font-bold text-white/70">لسا ما عندك حركات نقاط</p>
        <p className="text-[12px] leading-relaxed text-white/45">افز بمباراة كاملة وخذ +10 نقاط، وبتظهر هنا. الخسارة والتعادل ما ينقصون رصيدك أبداً، والخصم الوحيد مشتريات تختارها بنفسك.</p>
      </div>
    );
  return (
    <ul className="q-card divide-y divide-white/6 !p-0">
      {eco.transactions.map((tx) => (
        <li key={tx.id} className="flex items-center gap-3 px-4 py-3">
          <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', tx.delta >= 0 ? 'bg-q-green/15' : 'bg-q-red/12')}>
            <BrandIcon name={tx.delta >= 0 ? 'correct' : 'gift'} size="1.5rem" />
          </span>
          <span className="min-w-0 flex-1 text-start">
            <span className="block truncate text-sm font-black">{reasonLabel(tx.reason)}</span>
            <span className="block text-[11px] font-bold text-white/45">
              {txDate(tx.createdAt)}
              {tx.balanceAfter !== null && <> · الرصيد بعدها {fmt(tx.balanceAfter)}</>}
            </span>
          </span>
          <b className={cn('shrink-0 tabular-nums', tx.delta >= 0 ? 'text-q-green' : 'text-q-red')} dir="ltr">
            {tx.delta >= 0 ? '+' : '−'}
            {fmt(Math.abs(tx.delta))}
          </b>
        </li>
      ))}
    </ul>
  );
}

export function PageHead({ icon, title, sub, children }: { icon: BrandIconName; title: string; sub: string; children?: ReactNode }) {
  return (
    <header className="relative pt-4 pb-5 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-32 max-w-md rounded-full bg-q-purple/25 blur-3xl" />
      <div className="relative mx-auto mb-1 w-fit motion-safe:animate-float-y">
        <BrandIcon name={icon} full size="4rem" />
      </div>
      <h1 className="q-display relative text-5xl leading-[1.1]">{title}</h1>
      <p className="relative mx-auto mt-1 max-w-md text-[14px] leading-relaxed text-white/65">{sub}</p>
      {children}
    </header>
  );
}

/** How points are earned and spent — stated plainly in the store and the account. */
export function PointsRules() {
  const rows: { icon: BrandIconName; tone: string; title: string; text: ReactNode }[] = [
    {
      icon: 'win',
      tone: 'bg-q-gold/15',
      title: 'الفوز +10 لكل واحد',
      text: <>كل عضو مسجّل بـGoogle في الفريق الفائز ياخذ <b className="text-q-gold">+10 نقاط كاملة</b> لحسابه — ما تتقسم بينكم.</>,
    },
    {
      icon: 'solo',
      tone: 'bg-q-cyan/15',
      title: 'الفردي: الفائز وحده +10',
      text: <>في اللعب الفردي الفائز وحده ياخذ <b className="text-q-cyan">+10 نقاط</b>، وتعادل القمة ما يعطي أحد.</>,
    },
    {
      icon: 'heart',
      tone: 'bg-q-green/15',
      title: 'الخسارة والتعادل: صفر خصم',
      text: <>رصيدك <b className="text-q-green">ما ينقص أبداً</b> بسبب نتيجة مباراة — الخسارة والتعادل صفر، بدون أي خصم إطلاقاً.</>,
    },
    {
      icon: 'gift',
      tone: 'bg-q-purple/15',
      title: 'الخصم فقط لما تختار تشتري',
      text: <>النقاط تنخصم بس في مشتريات تختارها بنفسك من المتجر، وكل حركة مبينة في سجل نقاطك بسببها.</>,
    },
  ];
  return (
    <section className="mb-7">
      <SectionHead icon="points" title="قواعد النقاط" sub="واضحة وبسيطة: الفوز يزيدك، والخسارة ما تنقصك" />
      <ul className="grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <li key={r.title} className="q-card flex items-start gap-3 p-4">
            <span className={cn('grid size-13 shrink-0 place-items-center rounded-2xl', r.tone)}>
              <BrandIcon name={r.icon} full size="2.4rem" />
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-black">{r.title}</span>
              <span className="mt-0.5 block text-[12.5px] leading-relaxed text-white/65">{r.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-center text-[12px] leading-relaxed font-bold text-white/50">
        لك 3 ألعاب مجانية كل يوم بتوقيت السعودية، تتجدد منتصف الليل — وتنحسب اللعبة عند بدء مباراة فعلية، مو عند إنشاء غرفة أو الانتظار في اللوبي.
      </p>
    </section>
  );
}
