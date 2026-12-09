import { lazy } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { UserDataProvider } from './context/UserDataContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import RootLayout from './layouts/RootLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import ProtectedRoute from './layouts/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import OfflinePage from './pages/OfflinePage.jsx';
import RouteError from './pages/RouteError.jsx';

// Code-split pages. They are fetched in the background once the first page is idle,
// so a later click never waits on the network or flashes a loading screen.
const pages = {
  about: () => import('./pages/AboutPage.jsx'),
  catalog: () => import('./pages/CatalogPage.jsx'),
  object: () => import('./pages/ObjectPage.jsx'),
  dashboard: () => import('./pages/DashboardPage.jsx'),
  sessions: () => import('./pages/sessions/SessionsPage.jsx'),
  sessionsIndex: () => import('./pages/sessions/SessionsIndex.jsx'),
  sessionNew: () => import('./pages/sessions/SessionCreatePage.jsx'),
  session: () => import('./pages/sessions/SessionDetailPage.jsx'),
  profile: () => import('./pages/ProfilePage.jsx'),
  login: () => import('./pages/LoginPage.jsx'),
  signup: () => import('./pages/SignupPage.jsx')
};
if (typeof window !== 'undefined') {
  const warm = () => Object.values(pages).forEach((load) => load().catch(() => {}));
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
  window.addEventListener('load', () => idle(warm, { timeout: 4000 }), { once: true });
}
const AboutPage = lazy(pages.about);
const CatalogPage = lazy(pages.catalog);
const ObjectPage = lazy(pages.object);
const DashboardPage = lazy(pages.dashboard);
const SessionsPage = lazy(pages.sessions);
const SessionsIndex = lazy(pages.sessionsIndex);
const SessionCreatePage = lazy(pages.sessionNew);
const SessionDetailPage = lazy(pages.session);
const ProfilePage = lazy(pages.profile);
const LoginPage = lazy(pages.login);
const SignupPage = lazy(pages.signup);

const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'catalog', element: <CatalogPage /> },
      { path: 'catalog/:objectId', element: <ObjectPage /> },
      { path: 'offline', element: <OfflinePage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'profile', element: <ProfilePage /> },
          {
            path: 'sessions',
            element: <SessionsPage />,
            children: [
              { index: true, element: <SessionsIndex /> },
              { path: 'new', element: <SessionCreatePage /> },
              { path: ':sessionId', element: <SessionDetailPage /> }
            ]
          }
        ]
      },
      { path: '*', element: <NotFoundPage /> }
    ]
  },
  {
    element: <AuthLayout />,
    errorElement: <RouteError />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> }
    ]
  }
]);

export default function App() {
  return (
    <AuthProvider>
      <UserDataProvider>
        <ToastProvider>
          <RouterProvider router={router} future={{ v7_startTransition: true }} />
        </ToastProvider>
      </UserDataProvider>
    </AuthProvider>
  );
}
