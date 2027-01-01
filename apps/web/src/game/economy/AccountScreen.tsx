import { useQueryClient } from '@tanstack/react-query';
import { BrandIcon } from '@/brand/BrandIcon';
import { serverUrl } from '@/lib/server';
import { cn } from '@/lib/utils';
import { usePlayerAuth } from '../PlayerAuth';
import { fmt, useEconomy, type Economy } from './economy';
import { EconomyError, EconomyLoading, EconomyStrip, GamesPips, GuestBanner, ItemPreview, PageHead, PointsRules, SectionHead, TransactionList } from './parts';

/** «حسابي»: who you are, your points and games, what you wear, your history, and leaving. */
export function AccountScreen({ onOpenStore }: { onOpenStore: () => void }) {
  const { data: eco, isLoading, isError, refetch } = useEconomy();
  if (isLoading) return <EconomyLoading />;
  if (isError || !eco) return <EconomyError onRetry={() => void refetch()} />;
  return <Account eco={eco} onOpenStore={onOpenStore} />;
}

function Account({ eco, onOpenStore }: { eco: Economy; onOpenStore: () => void }) {
  const { user, signOut, deleteAccount } = usePlayerAuth();
  const qc = useQueryClient();
  const guest = !eco.signedIn || !user;
  const equipped = (['frame', 'nameColor', 'teamBadge'] as const)
    .map((slot) => ({ slot, item: eco.catalog.find((i) => i.id === eco.cosmetics.equipped[slot]) }))
    .filter((x) => x.item);
  const claimable = (eco.dailyReward.available ? 1 : 0) + eco.challenges.filter((c) => c.complete && !c.claimed).length;

  const afterAuthChange = () => void qc.invalidateQueries({ queryKey: ['economy-me'] });

  return (
    <div className="animate-fade-up">
      <PageHead icon="solo" title="حسابي" sub="نقاطك وألعابك وتجميلياتك وسجلّك — كلها هنا." />

      {/* Who you are */}
      <div className="q-glass relative mb-4 overflow-hidden p-4">
        <div aria-hidden className="pointer-events-none absolute -top-14 -start-8 size-44 rounded-full bg-q-cyan/18 blur-3xl" />
        <div className="relative flex items-center gap-3.5">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="" className="size-16 shrink-0 rounded-full object-cover ring-2 ring-q-gold/70" referrerPolicy="no-referrer" />
          ) : (
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-q-purple/25 ring-2 ring-q-purple/50">
              <BrandIcon name={user ? 'jim' : 'solo'} full size="2.9rem" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="q-display truncate text-[30px] leading-tight">{user ? user.displayName : 'ضيف'}</p>
            {user?.email && (
              <p className="truncate text-[12.5px] font-bold text-white/55" dir="ltr">
                {user.email}
              </p>
            )}
            <p className={cn('mt-0.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black', user ? 'bg-q-cyan/15 text-q-cyan' : 'bg-white/8 text-white/60')}>
              <BrandIcon name={user ? 'check' : 'secret'} /> {user ? 'مسجّل بـGoogle — نقاطك محفوظة' : 'تلعب كضيف'}
            </p>
          </div>
          {eco.streak > 0 && (
            <div className="shrink-0 text-center">
              <BrandIcon name="streak" full size="2.6rem" className="motion-safe:animate-streak" />
              <p className="text-[11px] font-black text-q-orange tabular-nums">{fmt(eco.streak)} {eco.streak === 1 ? 'يوم' : 'أيام'}</p>
              <p className="text-[10px] font-bold text-white/45">سلسلتك</p>
            </div>
          )}
        </div>
      </div>

      {guest && (
        <div className="mb-4">
          <GuestBanner />
        </div>
      )}

      <EconomyStrip eco={eco} onOpenStore={onOpenStore} className="mb-3" />
      <div className="mb-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[12px] font-bold text-white/55">
        <span className="inline-flex items-center gap-2">
          ألعابك المجانية اليوم <GamesPips eco={eco} />
        </span>
        <span aria-hidden className="text-white/20">•</span>
        <span className={eco.tripleUnlocked ? 'text-q-gold' : undefined}>
          <BrandIcon name={eco.tripleUnlocked ? 'unlock' : 'lock'} /> طور «اعكس» {eco.tripleUnlocked ? 'مفتوح لك' : 'مقفل — افتحه من المتجر'}
        </span>
        {claimable > 0 && (
          <>
            <span aria-hidden className="text-white/20">•</span>
            <button type="button" onClick={onOpenStore} className="font-black text-q-gold underline-offset-4 hover:underline">
              <BrandIcon name="gift" /> عندك {fmt(claimable)} {claimable === 1 ? 'مكافأة جاهزة' : 'مكافآت جاهزة'} في المتجر
            </button>
          </>
        )}
      </div>

      <PointsRules />

      {/* What you wear */}
      <section className="mb-7">
        <SectionHead icon="sparkle" title="تجميلياتي" sub={equipped.length ? 'اللي يظهر مع اسمك في اللعبة الحين' : 'لسا ما جهّزت شي — جرّب المتجر'} />
        {equipped.length ? (
          <ul className="grid grid-cols-3 gap-3">
            {equipped.map(({ slot, item }) => (
              <li key={slot} className="q-card flex flex-col items-center p-3 text-center ring-1 ring-q-gold/50">
                <ItemPreview item={item!} sampleName={user?.displayName ?? 'اسمك'} />
                <span className="mt-1.5 text-[12px] leading-tight font-black">{item!.title}</span>
                <span className="text-[10.5px] font-bold text-white/45">{slot === 'frame' ? 'إطار' : slot === 'nameColor' ? 'لون الاسم' : 'شعار الفريق'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <button type="button" onClick={onOpenStore} className="q-card q-spot flex w-full items-center gap-3 p-4 text-start">
            <BrandIcon name="gift" full size="2.8rem" />
            <span className="flex-1">
              <span className="block font-black">زيّن اسم فريقك</span>
              <span className="block text-[12px] text-white/55">إطارات وألوان اسم وشعارات بالنقاط اللي تكسبها من اللعب.</span>
            </span>
            <span className="text-white/40" aria-hidden>←</span>
          </button>
        )}
      </section>

      {/* Points history */}
      <section className="mb-7">
        <SectionHead icon="stats" title="سجل النقاط" sub="الدخل من الفوز والمكافآت — والخصم فقط مشتريات اخترتها بنفسك، ولا خصم أبداً بسبب خسارة أو تعادل" />
        <TransactionList eco={eco} />
      </section>

      {/* Leaving */}
      {user && (
        <section className="mb-7">
          <SectionHead icon="settings" title="الحساب" />
          <div className="grid gap-2.5">
            <button
              type="button"
              onClick={() => void signOut().then(afterAuthChange)}
              className="flex min-h-13 items-center justify-center gap-2 rounded-xl border border-q-line bg-q-panel/70 text-[15px] font-black text-white/85 transition-all active:scale-[0.98]"
            >
              <BrandIcon name="exit" size="1.5em" /> تسجيل الخروج
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('تبي تحذف حسابك وبياناته نهائياً؟ نقاطك ومشترياتك وسجلّك بينحذفون معه، وتقدر بعدها تلعب كضيف.'))
                  void deleteAccount().then(afterAuthChange);
              }}
              className="flex min-h-13 items-center justify-center gap-2 rounded-xl border border-q-red/40 bg-q-red/10 text-[15px] font-black text-q-red transition-all active:scale-[0.98]"
            >
              <BrandIcon name="close" size="1.5em" /> حذف الحساب نهائياً
            </button>
          </div>
        </section>
      )}

      <nav className="mt-2 flex justify-center gap-4 text-xs text-white/40" aria-label="روابط">
        <a href={serverUrl('/privacy')} target="_blank" rel="noopener noreferrer" className="hover:text-q-gold">
          سياسة الخصوصية
        </a>
        <a href={serverUrl('/terms')} target="_blank" rel="noopener noreferrer" className="hover:text-q-gold">
          شروط الاستخدام
        </a>
        <a href={serverUrl('/support')} target="_blank" rel="noopener noreferrer" className="hover:text-q-gold">
          الدعم
        </a>
      </nav>
    </div>
  );
}
