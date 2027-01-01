import { ACTION_SECONDS, ANSWER_SECONDS, isSpecial, type Action, type RoomView, type TeamIndex } from '@quiz/shared';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Kbd } from '@/lib/hotkeys';
import { cn } from '@/lib/utils';
import { send } from '../connection';
import { BrandIcon, iconize } from '@/brand/BrandIcon';
import { actionInfo, actionLabel, Countdown, decisionOutcome, QuestionImage, Scorebar, TEAM_TINT, teamName, WaitDots } from '../ui';

function useCategory(view: RoomView) {
  return view.categories.find((c) => c.id === view.question?.categoryId);
}

function optionTone(view: RoomView, i: number, mine: number | null) {
  const r = view.result;
  if (r) {
    if (i === r.correctIndex) return 'border-q-green bg-q-green/12 text-[#2ecc71]';
    if (r.answers.includes(i)) return 'border-q-red bg-q-red/12 text-q-red';
    return 'border-q-line opacity-60';
  }
  if (i === mine) return 'border-q-blue bg-q-blue/10';
  return 'border-q-line';
}

/** A team's phone during a round. */
export function QuestionScreen({ view, deadline }: { view: RoomView; deadline: number | null }) {
  const q = view.question!;
  const cat = useCategory(view);
  const team = view.you as TeamIndex;
  const isMember = view.role === 'member';
  const other = (team === 0 ? 1 : 0) as TeamIndex;
  const lbl = actionLabel(view.variant);
  // Optimistic lock so a double tap doesn't send twice; the server state replaces it.
  const [sent, setSent] = useState<'action' | 'answer' | null>(null);
  useEffect(() => setSent(null), [view.phase, view.myAction, view.myAnswer]);

  /** Members only vote (and may change it until the captain decides); the captain's tap is final. */
  async function vote(key: string) {
    const res = await send('game:vote', { key });
    if (!res.ok) toast.error(res.error);
  }
  async function act(action: Action) {
    if (isMember) return vote(action);
    setSent('action');
    const res = await send('game:action', { action });
    if (!res.ok) {
      setSent(null);
      toast.error(res.error);
    }
  }
  async function answer(index: number) {
    if (isMember) return vote(String(index));
    setSent('answer');
    const res = await send('game:answer', { index });
    if (!res.ok) {
      setSent(null);
      toast.error(res.error);
    }
  }
  const count = (key: string) => view.votes?.counts[key] ?? 0;
  const voted = (key: string) => view.votes?.mine === key;
  const teamSize = view.teams[team]?.members.length ?? 1;

  const stole = isSpecial(view.myAction);
  const mine = view.myAction ? actionInfo(view.variant, view.myAction) : null;
  const triple = view.variant === 'triple';
  const canAnswer = view.phase === 'answer' && !stole && view.myAnswer === null && (isMember || sent !== 'answer');

  return (
    <div className="motion-safe:animate-fx-zoom">
      <Scorebar view={view} />
      <Countdown deadline={deadline} total={view.phase === 'answer' ? ANSWER_SECONDS : (view.actionSeconds ?? ACTION_SECONDS)} />

      <div className="mb-2.5 rounded-2xl border border-q-line bg-q-panel p-4">
        <div className="mb-1.5 text-[11px] font-bold tracking-widest text-q-gold">
          {iconize(cat?.icon)} {cat?.name}
        </div>
        <div className="mb-2 inline-block rounded-lg border border-q-cyan/30 bg-q-cyan/15 px-2.5 py-0.5 text-xs font-bold text-q-cyan">{q.points} نقطة</div>
        <div className="text-[17px] leading-relaxed font-bold">{q.text}</div>
        <QuestionImage url={(view.phase === 'result' && view.result?.revealUrl) || q.imageUrl} type={q.type} revealed={view.phase === 'result'} />
      </div>

      {view.phase === 'action' &&
        (view.myAction === null && (isMember || sent !== 'action') ? (
          <>
            <div className="mb-2 text-center text-[13px] text-white/70">
              {isMember ? (
                <>
                  صوّت لفريقك — <b className="text-white">الرئيس يقرر</b>
                </>
              ) : (
                <>
                  اختار قرارك <b className="text-white">سراً</b>
                  {teamSize > 1 && ' (الأرقام = أصوات أعضاء فريقك)'}
                </>
              )}
            </div>
            <div className={cn('mb-2.5 grid gap-2.5', triple ? 'grid-cols-3' : 'grid-cols-2')}>
              <button
                type="button"
                data-hotkey="swap"
                onClick={() => act('steal')}
                className={cn(
                  'rounded-xl bg-linear-to-br from-q-red to-[#c0392b] px-3 py-4 text-sm leading-normal font-black transition-transform hover:-translate-y-0.5 motion-safe:animate-fx-ring',
                  voted('steal') && 'ring-2 ring-white',
                )}
              >
                {lbl.icon} {lbl.short}
                <Kbd k="S" />
                {count('steal') > 0 && <span className="ms-1.5 rounded-full bg-black/30 px-2 py-0.5 text-[11px]"><BrandIcon name="vote" /> {count('steal')}</span>}
                <small className="block text-[11px] leading-snug font-bold opacity-90">{decisionOutcome(view.variant, 'steal', q.points)}</small>
              </button>
              <button
                type="button"
                data-hotkey="answer"
                onClick={() => act('answer')}
                className={cn(
                  'rounded-xl bg-linear-to-br from-q-green to-[#1e8449] px-3 py-4 text-sm leading-normal font-black transition-transform hover:-translate-y-0.5 motion-safe:animate-fx-ring',
                  voted('answer') && 'ring-2 ring-white',
                )}
              >
                <BrandIcon name="answer" /> جاوب
                <Kbd k="A" />
                {count('answer') > 0 && <span className="ms-1.5 rounded-full bg-black/30 px-2 py-0.5 text-[11px]"><BrandIcon name="vote" /> {count('answer')}</span>}
                <small className="block text-[11px] leading-snug font-bold opacity-90">{decisionOutcome(view.variant, 'answer', q.points, view.streaks?.[team] ?? 0)}</small>
              </button>
              {triple && (
                <button
                  type="button"
                  data-hotkey="reverse"
                  onClick={() => act('reverse')}
                  className={cn(
                    'rounded-xl bg-linear-to-br from-q-purple to-[#6c3483] px-3 py-4 text-sm leading-normal font-black transition-transform hover:-translate-y-0.5',
                    voted('reverse') && 'ring-2 ring-white',
                  )}
                >
                  <BrandIcon name="reverse" /> اعكس
                  <Kbd k="D" />
                  {count('reverse') > 0 && <span className="ms-1.5 rounded-full bg-black/30 px-2 py-0.5 text-[11px]"><BrandIcon name="vote" /> {count('reverse')}</span>}
                  <small className="block text-[11px] leading-snug font-bold opacity-90">{decisionOutcome(view.variant, 'reverse', q.points)}</small>
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-q-gold/25 bg-q-gold/8 p-3.5 text-center">
            <div className="mb-1 text-3xl">{iconize(mine ? mine.icon : '🔒')}</div>
            <div className="text-sm font-bold text-q-gold">
              {isMember ? 'قرر رئيس الفريق: ' : ''}
              {view.myAction === 'answer' ? 'اخترت الإجابة!' : mine ? `اخترت ال${mine.full}!` : 'قرارك محفوظ!'}
            </div>
            <div className="mt-1 text-[11px] text-white/70">
              <WaitDots /> {view.decided[other] ? 'الفريق الثاني اختار — لحظات...' : 'في انتظار قرار الفريق الثاني'}
            </div>
          </div>
        ))}

      {view.phase !== 'action' && (
        <>
          <div className="mb-2 text-center text-[13px] text-white/70">
            {view.phase === 'result' ? (
              <b className="text-white">النتيجة</b>
            ) : stole ? (
              <>
                {mine?.icon} <b className="text-white">اخترت ال{mine?.full}</b> — في انتظار جواب الخصم...
              </>
            ) : canAnswer ? (
              <b className="text-white">{isMember ? 'صوّت على الإجابة — الرئيس يقرر' : 'اختار إجابتك'}</b>
            ) : (
              <b className="text-white">انتظار الفريق الثاني...</b>
            )}
          </div>
          <div className="mb-2.5 grid grid-cols-2 gap-2">
            {q.options.map((opt, i) => (
              <button
                key={i}
                type="button"
                disabled={!canAnswer}
                data-hotkey={canAnswer ? String(i + 1) : undefined}
                onClick={() => answer(i)}
                className={cn(
                  'rounded-xl border-[1.5px] bg-q-bg px-3 py-3.5 text-sm font-bold transition-colors',
                  optionTone(view, i, view.myAnswer),
                  canAnswer && 'hover:border-q-gold hover:bg-q-gold/6',
                  canAnswer && voted(String(i)) && 'border-q-cyan bg-q-cyan/10',
                  !canAnswer && 'cursor-default',
                )}
              >
                {opt}
                {canAnswer && <Kbd k={String(i + 1)} />}
                {canAnswer && count(String(i)) > 0 && <span className="ms-1.5 text-[11px] font-bold text-q-cyan"><BrandIcon name="vote" /> {count(String(i))}</span>}
              </button>
            ))}
          </div>
          {view.phase === 'answer' && !canAnswer && (
            <div className="p-2.5 text-center text-xs text-white/70">
              <WaitDots /> في انتظار إجابة الفريق الثاني...
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** The TV in tv mode: big question, options, and whether each team has locked in. */
export function TvQuestionScreen({ view, deadline }: { view: RoomView; deadline: number | null }) {
  const q = view.question!;
  const cat = useCategory(view);
  const lbl = actionLabel(view.variant);

  return (
    <div className="motion-safe:animate-fx-zoom">
      <Scorebar view={view} />
      <Countdown deadline={deadline} total={view.phase === 'answer' ? ANSWER_SECONDS : (view.actionSeconds ?? ACTION_SECONDS)} />
      <div className="q-glass mb-4 p-6 text-center sm:p-10">
        <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full bg-q-gold/15 px-4 py-1 text-base font-black text-q-gold sm:text-lg">
            {iconize(cat?.icon)} {cat?.name}
          </span>
          <span className="rounded-full bg-q-cyan/15 px-4 py-1 text-base font-black text-q-cyan sm:text-lg">{q.points} نقطة</span>
        </div>
        <div className="text-2xl leading-normal font-black sm:text-4xl lg:text-5xl">{q.text}</div>
        <QuestionImage url={(view.phase === 'result' && view.result?.revealUrl) || q.imageUrl} type={q.type} revealed={view.phase === 'result'} large />
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {q.options.map((opt, i) => (
            <div key={i} className={cn('flex items-center gap-3 rounded-2xl border-2 bg-q-bg/80 p-3.5 text-start text-lg font-black transition-all sm:p-5 sm:text-2xl', optionTone(view, i, null))}>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-base sm:size-11 sm:text-xl">{i + 1}</span>
              {opt}
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {([0, 1] as const).map((t) => {
          const action = view.result?.actions[t];
          const [icon, txt] = action
            ? [actionInfo(view.variant, action).icon, action === 'answer' ? 'أجاب' : actionInfo(view.variant, action).short]
            : view.phase === 'answer'
              ? ['🔒', 'قرّر — يجاوب الآن...']
              : view.decided[t]
                ? ['🔒', 'اختار قراره — ينتظر...']
                : [<BrandIcon name="time" />, 'في انتظار القرار...'];
          return (
            <div key={t} className={cn('rounded-xl border p-3 text-center', TEAM_TINT[t])}>
              <div className="mb-1 text-sm font-bold text-white/60 sm:text-base">{teamName(view, t)}</div>
              <div className="mb-0.5 text-3xl">{iconize(icon)}</div>
              <div className="text-sm text-white/85 sm:text-lg">{txt}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
