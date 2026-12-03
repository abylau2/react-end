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

// Code-split pages: each loads only when its route is first visited.
const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const CatalogPage = lazy(() => import('./pages/CatalogPage.jsx'));
const ObjectPage = lazy(() => import('./pages/ObjectPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const SessionsPage = lazy(() => import('./pages/sessions/SessionsPage.jsx'));
const SessionsIndex = lazy(() => import('./pages/sessions/SessionsIndex.jsx'));
const SessionCreatePage = lazy(() => import('./pages/sessions/SessionCreatePage.jsx'));
const SessionDetailPage = lazy(() => import('./pages/sessions/SessionDetailPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const SignupPage = lazy(() => import('./pages/SignupPage.jsx'));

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
          <RouterProvider router={router} />
        </ToastProvider>
      </UserDataProvider>
    </AuthProvider>
  );
}
