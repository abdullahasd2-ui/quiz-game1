import { useEffect, useState } from 'react';
import { BrandIcon } from '@/brand/BrandIcon';
import { useSearchParams } from 'react-router';
import { play, resumeAudioIfNeeded, unlockAudio } from './fx/sound';
import { SoundToggle } from './fx/SoundToggle';
import { Intro } from './fx/Intro';
import { StreamerLink } from './fx/StreamerLink';
import { isNative } from '@/lib/links';
import { rememberBackToRoom, useBack } from '@/lib/back';
import { useGameFx } from './fx/useGameFx';
import { BoardScreen, WaitingForPick } from './screens/BoardScreen';
import { FinalScreen } from './screens/FinalScreen';
import { HideScreen } from './screens/HideScreen';
import { ListGameScreen } from './screens/ListGameScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LobbyScreen } from './screens/LobbyScreen';
import { QuestionScreen, TvQuestionScreen } from './screens/QuestionScreen';
import { PlayersButton, SoloPlayersButton } from './screens/PlayersPanel';
import { ResultOverlay } from './screens/ResultOverlay';
import { SoloGame } from './screens/SoloScreens';
import { Background3D } from '@/game/fx/Background3D';
import { useRoom } from './useRoom';
import { EntryScreen, PlayerAuthProvider, usePlayerAuth } from './PlayerAuth';
import { BottomNav, type MainTab } from './economy/BottomNav';
import { StoreScreen } from './economy/StoreScreen';
import { AccountScreen } from './economy/AccountScreen';
import { cn } from '@/lib/utils';
import { savedRoom } from './connection';
import { GameQuick } from '@/quick/GameQuick';
import { GameStart } from './fx/GameStart';
import { useCardSpotlight } from '@/lib/spotlight';
import { recordGame } from '@/quick/stats';
import { CornerTools, HotkeysHelp, useHotkeys, useWakeLock, type HotkeyRow } from '@/lib/hotkeys';

const GAME_KEYS: HotkeyRow[] = [
  ['A', 'جاوب (قرارك في السؤال)'],
  ['S', 'بادل أو اقلب'],
  ['D', 'اعكس (في «جاوب أو بادل أو اعكس»)'],
  ['1 / 2 / 3 / 4', 'اختيار الجواب'],
  ['1 … 9 / 0', 'اختيار الصندوق في «خبّي أو اكشف» (0 = الصندوق العاشر)'],
  ['H', 'طلب التلميح في «خبّي أو اكشف»'],
  ['Enter / Space', 'الزر الرئيسي: ابدأ اللعبة، التالي، العب مرة ثانية'],
  ['M', 'كتم الأصوات أو تشغيلها'],
  ['Ctrl+K / /', 'فتح مركز الاختصارات'],
];

export function GamePage() {
  return (
    <PlayerAuthProvider>
      <GamePageInner />
    </PlayerAuthProvider>
  );
}

function GamePageInner() {
  const auth = usePlayerAuth();
  const { view, solo, deadline, connected, resuming, leave } = useRoom();
  // اللعب / المتجر / حسابي: one page, three tabs (the bottom bar). A room always returns to «اللعب».
  const [tab, setTab] = useState<MainTab>('play');
  const goTab = (t: MainTab) => {
    setTab(t);
    window.scrollTo({ top: 0 });
  };
  useEffect(() => {
    if (view || solo) setTab('play');
  }, [view, solo]);
  const [params] = useSearchParams();
  useGameFx(view);
  useCardSpotlight();
  // No fullscreen in the main game (phones and the app); the stream pages keep it.
  const { help, setHelp } = useHotkeys(undefined, { fullscreen: false });
  // The screen stays on from the lobby to the final result.
  useWakeLock(Boolean((view ?? solo) && (view ?? solo)!.status !== 'done'));
  // The player's own record (on this device) when a game reaches its final screen.
  useEffect(() => {
    if (view?.status === 'done') recordGame(view);
  }, [view]);
  // iOS suspends audio while the app is in the background.
  useEffect(() => {
    const wake = () => document.visibilityState === 'visible' && resumeAudioIfNeeded();
    document.addEventListener('visibilitychange', wake);
    return () => document.removeEventListener('visibilitychange', wake);
  }, []);

  // «رجوع» for each step: the lobby goes back to the room step (mode kept); a game asks first, since leaving ends it
  // for you. Android's back button does the same (lib/back.ts).
  const status = (view ?? solo)?.status ?? null;
  const backToRoom = () => {
    // The host going back closes the room for everyone who joined: ask first, only then.
    const others = solo ? solo.players.length > 1 : Boolean(view && view.teams.filter(Boolean).length > 1);
    const host = solo ? solo.host : Boolean(view?.canKick);
    if (host && others && !window.confirm('إذا رجعت، الغرفة تنقفل على اللي دخلوا. تبي ترجع؟')) return;
    rememberBackToRoom({ variant: (view ?? solo)!.variant, solo: Boolean(solo), mode: view?.mode ?? 'mobile' });
    void leave();
  };
  const leaveGame = () => {
    if (window.confirm('تبي تطلع من اللعبة؟ تقدر ترجع لها بنفس كود الغرفة.')) void leave();
  };
  useBack(() => (goTab('play'), true), !view && !solo && tab !== 'play');
  useBack(() => {
    if (status === 'lobby') backToRoom();
    else if (status === 'playing') leaveGame();
    else void leave();
    return true;
  }, Boolean(view ?? solo) && !resuming);

  let screen;
  if (resuming) {
    screen = (
      <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-3.5">
        <div className="size-11 animate-spin rounded-full border-4 border-q-line border-t-q-gold" />
        <div className="text-sm text-white/70">جاري استرجاع الغرفة...</div>
      </div>
    );
  } else if (solo) {
    screen = <SoloGame view={solo} deadline={deadline} onPlayAgain={leave} />;
  } else if (!view) {
    const code = params.get('code')?.toUpperCase() ?? '';
    // First entry: Google or guest. An invite link or a saved room goes straight in, as before.
    if (!auth.entered && !code && !savedRoom.get()) {
      screen = <EntryScreen />;
    } else if (tab === 'store') {
      screen = <StoreScreen />;
    } else if (tab === 'account') {
      screen = <AccountScreen onOpenStore={() => goTab('store')} />;
    } else {
      // Keyed so an invite link opened while on the home screen refills the form.
      screen = <HomeScreen key={code} initialCode={code} initialSolo={params.get('solo') === '1'} onOpenStore={() => goTab('store')} />;
    }
  } else if (view.status === 'lobby') {
    screen = <LobbyScreen view={view} />;
  } else if (view.status === 'done') {
    screen = <FinalScreen view={view} onPlayAgain={leave} />;
  } else if (view.variant === 'list' && view.list) {
    screen = <ListGameScreen view={view} deadline={deadline} />;
  } else if (view.variant === 'hide' && view.hide) {
    screen = <HideScreen view={view} deadline={deadline} />;
  } else if (view.phase === 'board') {
    screen = view.mode === 'tv' && view.you !== 'tv' && view.you !== view.turn ? <WaitingForPick view={view} /> : <BoardScreen view={view} />;
  } else {
    screen = view.you === 'tv' ? <TvQuestionScreen view={view} deadline={deadline} /> : <QuestionScreen view={view} deadline={deadline} />;
  }

  // Each new screen is dealt onto the table (see screen-in in index.css); within one question the screen stays put.
  const screenKey = solo
    ? `solo-${solo.status}-${solo.phase === 'board' ? 'board' : 'q'}-${solo.used.length}-${solo.list?.round ?? 0}`
    : !view
    ? `home-${tab}`
    : view.status !== 'playing'
      ? view.status
      : view.variant === 'list' && view.list
        ? `list-${view.list.round}-${view.phase === 'board' ? 'pick' : 'q'}`
        : view.variant === 'hide' && view.hide
        ? `hide-${view.hide.round}`
        : `${view.phase === 'board' ? 'board' : 'q'}-${view.used.length}`;

  // The bottom bar lives on the home/store/account screens only — never in the lobby or mid-game.
  const entryShowing = !view && !solo && !auth.entered && !params.get('code') && !savedRoom.get();
  const showNav = !view && !solo && !resuming && !entryShowing;

  return (
    <div
      className="dark relative isolate min-h-dvh bg-q-bg font-sans text-white"
      dir="rtl"
      onPointerDownCapture={(e) => {
        unlockAudio();
        const button = (e.target as HTMLElement).closest('button');
        if (button && !button.disabled && !button.hasAttribute('data-silent')) play('tap');
      }}
    >
      <Intro />
      <div className="q-aurora" aria-hidden />
      <div className="q-topfade" aria-hidden />
      <Background3D />
      <SoundToggle />
      <CornerTools fullscreen={false} onHelp={() => setHelp(true)} className="fixed top-[calc(var(--sat)+0.625rem)] right-[calc(var(--sar)+3.25rem)] z-40" />
      <HotkeysHelp open={help} onClose={() => setHelp(false)} rows={GAME_KEYS} fullscreen={false} />
      {!solo && auth.entered && (view || tab === 'play') && <GameQuick view={view} leave={leave} onKeys={() => setHelp(true)} raised={showNav} />}
      <GameStart status={view?.status ?? null} />
      {!view && !solo && tab === 'play' && auth.entered && !isNative() && <StreamerLink />}
      {status === 'lobby' && (
        <button
          type="button"
          onClick={backToRoom}
          className="fixed top-[calc(var(--sat)+0.625rem)] left-[calc(var(--sal)+0.625rem)] z-40 rounded-full border border-q-line bg-q-panel px-3.5 py-1.5 text-xs font-bold text-white/85"
        >
          → رجوع
        </button>
      )}
      {status === 'playing' && (
        <button
          type="button"
          onClick={leaveGame}
          className="fixed top-[calc(var(--sat)+0.625rem)] left-[calc(var(--sal)+0.625rem)] z-40 rounded-full border border-q-red/40 bg-q-red/15 px-3.5 py-1.5 text-xs text-q-red"
        >
          <BrandIcon name="exit" /> خروج من الغرفة
        </button>
      )}
      {view?.status === 'playing' && <PlayersButton view={view} />}
      {solo?.status === 'playing' && <SoloPlayersButton view={solo} />}
      {!connected && !resuming && (view || solo) && (
        <div className="fixed inset-x-0 top-0 z-40 bg-q-red/90 pt-[calc(var(--sat)+0.25rem)] pb-1 text-center text-xs font-bold" role="status">
          انقطع الاتصال — جاري إعادة الاتصال...
        </div>
      )}
      <main className={cn('relative z-10 mx-auto max-w-[960px] pr-[calc(var(--sar)+1rem)] pl-[calc(var(--sal)+1rem)] pt-[calc(var(--sat)+3.5rem)] sm:pr-[calc(var(--sar)+1.5rem)] sm:pl-[calc(var(--sal)+1.5rem)]', showNav ? 'pb-[calc(9.5rem+var(--sab))]' : 'pb-[calc(6rem+var(--sab))]')}>
        <div key={screenKey} className="motion-safe:animate-screen-in">
          {screen}
        </div>
      </main>
      {view?.status === 'playing' && view.phase === 'result' && <ResultOverlay view={view} />}
      {showNav && <BottomNav tab={tab} onTab={goTab} />}
    </div>
  );
}
