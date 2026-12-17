import { useEffect } from 'react';
import { Outlet, useBlocker, useNavigate } from 'react-router';
import { setNavigator, SPA_PATH } from './nav';
import { hasBackSteps, runBack } from './back';

/**
 * The browser's own back (the button, the swipe from the edge on iPhone and iPad) goes through the same steps as the
 * on-screen «رجوع»: a window closes, a lobby goes back to the start screen. With no step left it goes to the page before.
 */
export function RootLayout() {
  const navigate = useNavigate();
  // Links to other pages of the site go through the router (no reload), so every page is one step in the visit
  // and «رجوع» always has a page to go back to.
  useEffect(() => {
    setNavigator((to) => void navigate(to));
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target || a.hasAttribute('download') || a.origin !== window.location.origin || !SPA_PATH.test(a.pathname)) return;
      e.preventDefault();
      void navigate(a.pathname + a.search + a.hash);
    };
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
      setNavigator(null);
    };
  }, [navigate]);
  const blocker = useBlocker(({ historyAction }) => historyAction === 'POP' && hasBackSteps());
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (runBack()) blocker.reset();
    else blocker.proceed();
  }, [blocker]);
  return <Outlet />;
}
