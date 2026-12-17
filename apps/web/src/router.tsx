import { createBrowserRouter, Navigate } from 'react-router';
import { RequireAdmin } from './admin/auth';
import { AdminLayout } from './admin/AdminLayout';
import { AdminsPage } from './admin/pages/AdminsPage';
import { BankPage } from './admin/pages/BankPage';
import { CategoriesPage } from './admin/pages/CategoriesPage';
import { ImportPage } from './admin/pages/ImportPage';
import { LoginPage } from './admin/pages/LoginPage';
import { OverviewPage } from './admin/pages/OverviewPage';
import { QuestionEditPage } from './admin/pages/QuestionEditPage';
import { QuestionsPage } from './admin/pages/QuestionsPage';
import { KickStatsPage } from './admin/pages/KickStatsPage';
import { StatsPage } from './admin/pages/StatsPage';
import { GamePage } from './game/GamePage';
import { KickQuizScreen } from './kick/KickQuizScreen';
import { DuelPage } from './kick/DuelPage';
import { DuelScreen } from './kick/DuelScreen';
import { KickQuizPage } from './kick/KickQuizPage';
import { PrivacyPage } from './legal/PrivacyPage';
import { TermsPage } from './legal/TermsPage';
import { SupportPage } from './legal/SupportPage';
import { RootLayout } from './lib/RootLayout';

function KickRedirect() {
  return <Navigate to={`/kick/quiz${window.location.search}`} replace />;
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
    { path: '/', element: <GamePage /> },
    // The old picture-puzzle page is gone; its link (and Kick's redirect to it) goes to the stream quiz.
    { path: '/kick', element: <KickRedirect /> },
    { path: '/kick/quiz', element: <KickQuizPage /> },
    { path: '/kick/quiz/screen', element: <KickQuizScreen /> },
    { path: '/kick/duel', element: <DuelPage /> },
    { path: '/kick/duel/screen', element: <DuelScreen /> },
    { path: '/privacy', element: <PrivacyPage /> },
    { path: '/support', element: <SupportPage /> },
    { path: '/terms', element: <TermsPage /> },
    // Sound and effects gallery for developers; `import.meta.env.DEV` is false in builds, so this route and its code never ship.
    ...(import.meta.env.DEV ? [{ path: '/fx-demo', lazy: async () => ({ Component: (await import('./game/fx/FxDemo')).FxDemo }) }] : []),
    { path: '/admin/login', element: <LoginPage /> },
    {
      path: '/admin',
      element: <RequireAdmin />,
      children: [
        {
          element: <AdminLayout />,
          children: [
            { index: true, element: <OverviewPage /> },
            { path: 'questions', element: <QuestionsPage /> },
            { path: 'questions/new', element: <QuestionEditPage /> },
            { path: 'questions/:id', element: <QuestionEditPage /> },
            { path: 'bank', element: <BankPage /> },
            { path: 'categories', element: <CategoriesPage /> },
            { path: 'import', element: <ImportPage /> },
            { path: 'stats', element: <StatsPage /> },
            { path: 'kick', element: <KickStatsPage /> },
            { path: 'admins', element: <AdminsPage /> },
          ],
        },
      ],
    },
    { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
