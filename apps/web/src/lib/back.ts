import { useEffect, useRef } from 'react';

/**
 * «رجوع» from anywhere: the game's own back buttons and Android's back button go through the same steps.
 * Handlers are tried newest first (an open window before the screen under it); one that returns true handled it.
 */
const handlers: { current: () => boolean }[] = [];

/** Android's back button (apps/mobile): false means nothing on screen had a step to go back to. */
export function runBack(): boolean {
  for (let i = handlers.length - 1; i >= 0; i--) if (handlers[i]!.current()) return true;
  return false;
}

/** True while some screen or window has a step to go back to (the browser's back gesture then goes there first). */
export const hasBackSteps = () => handlers.length > 0;

/** Registers a back step while `active`. The latest `fn` is used, so it may read the component's current state. */
export function useBack(fn: () => boolean, active = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return;
    const h = { current: () => ref.current() };
    handlers.push(h);
    return () => {
      const i = handlers.indexOf(h);
      if (i >= 0) handlers.splice(i, 1);
    };
  }, [active]);
}

/** «رجوع» from the lobby to the room step on the home screen, keeping the chosen mode (read once by HomeScreen). */
const BACK_KEY = 'jb:back-to-room';
export type BackToRoom = { variant: string; solo: boolean; mode: 'mobile' | 'tv' };
export function rememberBackToRoom(b: BackToRoom) {
  try {
    sessionStorage.setItem(BACK_KEY, JSON.stringify(b));
  } catch {
    /* private mode: the home screen just starts at the top */
  }
}
/** Read without clearing (a state initializer may run twice); clear it once the screen is up. */
export function peekBackToRoom(): BackToRoom | null {
  try {
    const raw = sessionStorage.getItem(BACK_KEY);
    return raw ? (JSON.parse(raw) as BackToRoom) : null;
  } catch {
    return null;
  }
}
export function clearBackToRoom() {
  try {
    sessionStorage.removeItem(BACK_KEY);
  } catch {
    /* nothing to clear */
  }
}
