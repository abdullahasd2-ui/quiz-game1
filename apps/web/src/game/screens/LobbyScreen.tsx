import { ACTION_CHOICES, ACTION_SECONDS, ANSWER_SECONDS, MAX_BOARD_CATEGORIES, MAX_TEAM_SIZE, MIN_BOARD_CATEGORIES, type MemberView, type RoomView, type Seat, type Variant } from '@quiz/shared';
import { BrandIcon, iconize } from '@/brand/BrandIcon';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { shareInvite } from '@/lib/native';
import { PUBLIC_URL, serverUrl } from '@/lib/server';
import { Kbd } from '@/lib/hotkeys';
import { QrCode } from '@/lib/QrCode';
import { cn } from '@/lib/utils';
import { send } from '../connection';
import { takePreselected, useBus } from '@/quick/bus';
import { Steps, teamName } from '../ui';
import { isSelf, kickPlayer } from './PlayersPanel';
import { HotBadge, usePopular } from '../popular';
import { CosmeticName, Framed, cosmeticsOf, type ViewCosmetics } from '../economy/cosmetics';

function Slot({
  avatar,
  name,
  role,
  connected,
  you,
  tone,
  members,
  onKick,
  canKick,
  cosmetics,
}: {
  avatar: string;
  name: string | null;
  role?: string;
  connected: boolean;
  you: boolean;
  tone: string;
  members?: MemberView[];
  /** Host only: shows a remove button next to each player. */
  onKick?: (m: MemberView) => void;
  canKick?: (m: MemberView) => boolean;
  /** The captain's equipped cosmetics, if the server sent them on the team. */
  cosmetics?: ViewCosmetics;
}) {
  return (
    <div className={cn('rounded-xl border-2 bg-q-panel p-3.5 text-center transition-colors', connected ? 'border-q-green' : tone)}>
      <div className="mb-1 flex justify-center text-3xl">
        <Framed cosmetics={cosmetics} className="p-1">
          {cosmetics?.avatarUrl ? (
            <img src={cosmetics.avatarUrl} alt="" className="size-12 rounded-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            iconize(avatar)
          )}
        </Framed>
      </div>
      <div className="truncate text-[13px] font-bold">{name ? <CosmeticName name={name} cosmetics={cosmetics} /> : 'في انتظار...'}</div>
      {role && <div className="mt-0.5 text-[10px] font-bold text-q-purple">{role}</div>}
      <div className="mt-1 flex items-center justify-center gap-1 text-[11px] text-white/70">
        <span className={cn('inline-block size-1.5 rounded-full', connected ? 'bg-q-green' : 'animate-blink bg-q-gold')} />
        {connected ? (you ? 'أنت' : 'متصل') : name ? 'انقطع الاتصال' : 'ينتظر'}
      </div>
      {members && members.length > 0 && (
        <div className="mt-2 border-t border-q-line pt-2 text-[11px] text-white/60">
          <div className="mb-1 font-bold text-white/80">
            اللاعبون {members.length}/{MAX_TEAM_SIZE}
          </div>
          <ul className="grid gap-0.5">
            {members.map((m) => (
              <li key={m.id} className={cn('flex items-center justify-between gap-1', !m.connected && 'opacity-40')}>
                <span className="truncate">
                  {iconize(m.captain ? '👑 ' : '• ')}
                  <CosmeticName name={m.name} cosmetics={cosmeticsOf(m)} />
                </span>
                {onKick && canKick?.(m) && (
                  <button type="button" onClick={() => onKick(m)} aria-label={`طرد ${m.name}`} className="shrink-0 rounded-full border border-q-red/40 px-1.5 text-[10px] text-q-red">
                    طرد
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function LobbyScreen({ view }: { view: RoomView }) {
  const isTv = view.mode === 'tv';
  const host: Seat = isTv ? 'tv' : 0;
  const isMember = view.role === 'member';
  const isHost = view.you === host && !isMember;
  const ready = Boolean(view.teams[0] && view.teams[1]);

  useBus('lobby:invite', () => void copyLink());
  async function copyLink() {
    const link = `${PUBLIC_URL}/?code=${view.code}`;
    if (await shareInvite(link, `تعال العب معي جاوب أو بادل! كود الغرفة: ${view.code}`)) return;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('تم نسخ رابط الدعوة');
    } catch {
      toast.info(link);
    }
  }

  return (
    <div className="animate-fade-up">
      <Steps at={2} labels={['الطور', 'الغرفة', 'الفئات والبدء']} className="pt-2" />
      {/* Code and QR side by side, so the QR is on screen without scrolling. */}
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 pt-4 pb-2.5 text-center">
        <div>
          {isTv && <div className="mb-1.5 text-[13px] font-bold text-q-purple"><BrandIcon name="tv" /> وضع التلفاز</div>}
          <div className="mb-1.5 text-xs text-white/70">كود الغرفة — شاركه مع {isTv ? 'الفريقين' : 'صديقك'}</div>
          <div
            className="my-1.5 inline-block rounded-2xl bg-linear-to-l from-q-orange to-q-gold px-6 py-3 text-[32px] font-black tracking-[0.3em] text-black"
            dir="ltr"
            data-testid="room-code"
          >
            {view.code}
          </div>
          <div>
            <button type="button" onClick={copyLink} className="min-h-11 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-bold text-white/80 underline-offset-4 hover:border-q-gold/60 hover:text-q-gold">
              <BrandIcon name="link" /> نسخ رابط الدعوة
            </button>
          </div>
        </div>
        {/* Scan to join: the camera opens the invite link with the code filled in. */}
        <QrCode text={`${PUBLIC_URL}/?code=${view.code}`} label="📷 امسح وادخل" className={isTv ? 'w-40' : 'w-28'} />
      </div>

      <div className={cn('my-2.5 grid gap-2.5', isTv ? 'grid-cols-3' : 'grid-cols-2')}>
        {isTv && <Slot avatar="📺" name="التلفاز" role="المضيف" connected={view.tvConnected} you={view.you === 'tv'} tone="border-q-purple/50" />}
        {([0, 1] as const).map((t) => (
          <Slot
            key={t}
            avatar={t === 0 ? '🦁' : '🐯'}
            name={view.teams[t] ? teamName(view, t) : null}
            role={isTv ? (t === 0 ? 'الفريق الأول' : 'الفريق الثاني') : t === 0 ? 'مضيف' : undefined}
            connected={Boolean(view.teams[t]?.connected)}
            you={view.you === t}
            members={view.teams[t]?.members}
            cosmetics={cosmeticsOf(view.teams[t])}
            onKick={view.canKick ? kickPlayer : undefined}
            canKick={(m) => !isSelf(view, t, m)}
            tone={t === 0 ? 'border-q-blue/40' : 'border-q-red/40'}
          />
        ))}
      </div>

      {isMember && (
        <div className="mb-2 rounded-xl border border-q-cyan/30 bg-q-cyan/10 p-2.5 text-center text-xs text-q-cyan">
          أنت عضو في {teamName(view, view.you as 0 | 1)} — تصوّت مع فريقك والرئيس يقرر
        </div>
      )}
      {isHost ? (
        <>
          {view.variant === 'list' ? <ListPicker tv={isTv} canStart={ready} /> : <CategoryPicker tv={isTv} variant={view.variant} canStart={ready} />}
          {!ready && <div className="p-3 text-center text-sm text-white/60">{iconize('⏳ جهّز الفئات من الحين، والبدء يفتح لما ينضم الفريق الثاني...')}</div>}
        </>
      ) : (
        <div className="p-4 text-center text-sm text-white/60">
          {iconize(!ready ? '⏳ في انتظار انضمام الفريق الثاني...' : `⏳ في انتظار ${isTv ? 'المضيف (التلفاز)' : 'المضيف'} لبدء اللعبة...`)}
        </div>
      )}
    </div>
  );
}

const actionWord = (v: Variant) => (v === 'flip' ? 'جاوب أو اقلب' : v === 'triple' ? 'جاوب أو بادل أو اعكس' : 'جاوب أو بادل');

export function CategoryPicker({ tv, variant, canStart = true }: { tv: boolean; variant: Variant; canStart?: boolean }) {
  const { data: categories, isLoading, isError } = useQuery({ queryKey: ['public-categories'], queryFn: api.publicCategories });
  // Categories the player picked from the shortcuts before making the room start selected.
  const [selected, setSelected] = useState<number[]>(() => takePreselected().slice(0, MAX_BOARD_CATEGORIES));
  useBus('lobby:toggleCategory', (id) => {
    const c = categories?.find((x) => x.id === id);
    if (c?.playable) toggle(id);
  });
  const hotCats = usePopular()?.categories ?? [];
  const [starting, setStarting] = useState(false);
  // Time to decide جاوب / بادل each question (the answer itself stays 30 s). «خبّي أو اكشف» has its own times.
  const [actionSeconds, setActionSeconds] = useState<number>(ACTION_SECONDS);

  const toggle = (id: number) =>
    setSelected((s) => {
      if (s.includes(id)) return s.filter((x) => x !== id);
      if (s.length >= MAX_BOARD_CATEGORIES) {
        toast.error(`اختر ${MAX_BOARD_CATEGORIES} فئات كحد أقصى`);
        return s;
      }
      return [...s, id];
    });

  async function start() {
    if (selected.length < MIN_BOARD_CATEGORIES) return toast.error(`اختر ${MIN_BOARD_CATEGORIES} فئات على الأقل!`);
    setStarting(true);
    const res = await send('game:start', { categoryIds: selected, ...(variant === 'hide' ? {} : { actionSeconds }) });
    setStarting(false);
    if (!res.ok) toast.error(res.error);
  }

  return (
    <div>
      <div className="mb-2.5 text-center text-xs text-white/70">
        اختار الفئات ({MIN_BOARD_CATEGORIES} إلى {MAX_BOARD_CATEGORIES}) — مختار {selected.length}/{MAX_BOARD_CATEGORIES}
      </div>
      {isError && <div className="mb-2 text-center text-sm text-q-red">تعذر تحميل الفئات</div>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {isLoading && Array.from({ length: 8 }, (_, i) => <div key={i} className="h-[74px] animate-pulse rounded-xl bg-q-panel" />)}
        {categories?.map((c) => {
          const on = selected.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              disabled={!c.playable}
              onClick={() => toggle(c.id)}
              aria-pressed={on}
              title={c.playable ? undefined : 'ليس فيها سؤال مفعّل لكل النقاط'}
              className={cn(
                'q-spot relative rounded-xl border-2 px-1.5 py-3 text-center transition-all hover:-translate-y-0.5',
                hotCats.includes(c.id) && !on && 'border-orange-400/60',
                on ? 'border-q-gold bg-q-gold/8' : 'border-q-line bg-q-panel hover:border-q-gold/50',
                !c.playable && 'cursor-not-allowed opacity-35 hover:border-q-line',
              )}
            >
              {hotCats.includes(c.id) && c.playable && <HotBadge small />}
              <div className="mb-1 text-2xl">{iconize(c.icon)}</div>
              <div className="text-[11px] font-bold">{c.name}</div>
              {!c.playable && <div className="mt-0.5 text-[9px] text-white/70">غير مكتملة</div>}
            </button>
          );
        })}
      </div>
      {variant !== 'hide' && (
        <div className="mt-4">
          <div className="mb-1.5 text-center text-xs text-white/60">
            <BrandIcon name="time" /> وقت اختيار {actionWord(variant)} — وبعدها {ANSWER_SECONDS} ثانية للإجابة
          </div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="وقت الاختيار">
            {ACTION_CHOICES.map((sec) => (
              <button
                key={sec}
                type="button"
                role="radio"
                aria-checked={actionSeconds === sec}
                onClick={() => setActionSeconds(sec)}
                className={cn('rounded-xl border-2 py-2.5 text-sm font-black transition-all', actionSeconds === sec ? 'border-q-gold bg-q-gold/10' : 'border-q-line bg-q-panel hover:border-q-gold/50')}
              >
                {sec} ثانية
              </button>
            ))}
          </div>
        </div>
      )}
      <button type="button" data-hotkey="go" className={cn('mt-3', tv ? 'q-btn-tv' : 'q-btn-gold')} onClick={start} disabled={starting || !canStart}>
        {iconize(starting ? 'جاري البدء...' : canStart ? '🚀 ابدأ اللعبة!' : '⏳ بانتظار اكتمال اللاعبين')}
        <Kbd k="Enter" />
      </button>
    </div>
  );
}

/** «عدّها»: the list categories (the same as the stream's, «حروف» included) and the time to answer. */
export function ListPicker({ tv, solo = false, canStart = true }: { tv: boolean; solo?: boolean; canStart?: boolean }) {
  const { data: cats, isError } = useQuery({
    queryKey: ['list-categories'],
    queryFn: async () => (await (await fetch(serverUrl('/api/kick/lists/categories'))).json()) as { id: string; name: string; icon: string }[],
    staleTime: 60_000,
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [seconds, setSeconds] = useState<number>(30);
  const [starting, setStarting] = useState(false);
  // Everything picked by default once the categories arrive.
  useEffect(() => {
    if (cats && !selected.length) setSelected(cats.map((c) => c.id));
  }, [cats]); // eslint-disable-line react-hooks/exhaustive-deps

  async function start() {
    if (!selected.length) return toast.error('اختر فئة وحدة على الأقل');
    setStarting(true);
    const res = await send('game:start', { categoryIds: [], listCategories: selected, actionSeconds: seconds });
    setStarting(false);
    if (!res.ok) toast.error(res.error);
  }

  return (
    <div>
      <div className="mb-2.5 text-center text-xs text-white/70">
        فئات «عدّها» — {solo ? 'اللاعب' : 'الفريق'} اللي دوره يختار منها كل جولة · مختار {selected.length}{cats ? `/${cats.length}` : ''} (وحدة على الأقل)
      </div>
      {isError && <div className="mb-2 text-center text-sm text-q-red">تعذر تحميل الفئات</div>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {!cats && !isError && Array.from({ length: 7 }, (_, i) => <div key={i} className="h-[74px] animate-pulse rounded-xl bg-q-panel" />)}
        {cats?.map((c) => {
          const on = selected.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              onClick={() => setSelected((cur) => (on ? cur.filter((x) => x !== c.id) : [...cur, c.id]))}
              className={cn('q-spot rounded-xl border-2 px-1.5 py-3 text-center transition-all hover:-translate-y-0.5', on ? 'border-q-gold bg-q-gold/8' : 'border-q-line bg-q-panel hover:border-q-gold/50')}
            >
              <div className="mb-1 text-2xl">{iconize(c.icon)}</div>
              <div className="text-[12px] font-bold">{c.name}</div>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-center text-[11px] text-white/70">الأسئلة من السهلة للمتوسطة · كل جواب صح نقطة، {solo ? 'وأكثر ثلاثة لاعبين لقوا جوابًا صح ياخذون +5 و+3 و+2، والتعادل بمن وصل أول' : 'والفريق اللي يلقى أكثر ياخذ +5'}</p>
      <div className="mt-4">
        <div className="mb-1.5 text-center text-xs text-white/60"><BrandIcon name="time" /> وقت الكتابة لكل سؤال</div>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="وقت الكتابة">
          {ACTION_CHOICES.map((sec) => (
            <button
              key={sec}
              type="button"
              role="radio"
              aria-checked={seconds === sec}
              onClick={() => setSeconds(sec)}
              className={cn('rounded-xl border-2 py-2.5 text-sm font-black transition-all', seconds === sec ? 'border-q-gold bg-q-gold/10' : 'border-q-line bg-q-panel hover:border-q-gold/50')}
            >
              {sec} ثانية
            </button>
          ))}
        </div>
      </div>
      <button type="button" data-hotkey="go" className={cn('mt-3', tv ? 'q-btn-tv' : 'q-btn-gold')} onClick={start} disabled={starting || !canStart}>
        {iconize(starting ? 'جاري البدء...' : canStart ? '🚀 ابدأ اللعبة!' : '⏳ بانتظار اكتمال اللاعبين')}
        <Kbd k="Enter" />
      </button>
    </div>
  );
}
