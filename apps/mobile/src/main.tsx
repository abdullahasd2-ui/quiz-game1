import { App } from '@capacitor/app';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { DirectionProvider } from '@/components/ui/direction';
import { Toaster } from '@/components/ui/sonner';
import { GamePage } from '@/game/GamePage';
import { runBack } from '@/lib/back';
import './app.css';

/** Invite links (https://jawabbadel.com/?code=XXXX) carry the room code. */
function codeFrom(url: string) {
  try {
    return new URL(url).searchParams.get('code')?.toUpperCase() ?? null;
  } catch {
    return null;
  }
}

const router = createMemoryRouter([{ path: '/', element: <GamePage /> }]);

App.addListener('appUrlOpen', ({ url }) => {
  const code = codeFrom(url);
  if (code) void router.navigate(`/?code=${code}`);
});
// Android's back button goes back one step like the game's own «رجوع» (an open window closes, the room step goes
// back to the modes, the lobby back to the room step, a game asks before leaving); with no step left it sends the
// app to the background instead of quitting.
App.addListener('backButton', () => {
  if (!runBack()) void App.minimizeApp();
});

// Phones lying on the table between turns shouldn't lock.
KeepAwake.keepAwake().catch(() => {});
StatusBar.setStyle({ style: Style.Dark }).catch(() => {});

const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DirectionProvider dir="rtl">
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <Toaster position="bottom-center" richColors />
      </QueryClientProvider>
    </DirectionProvider>
  </StrictMode>,
);

void SplashScreen.hide();
// This bundle started fine; without it the updater rolls back to the previous bundle after 10s.
CapacitorUpdater.notifyAppReady().catch(() => {});
