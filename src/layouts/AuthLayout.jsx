import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import AuthSky from '../features/sky/AuthSky.jsx';
import OfflineBanner from '../components/OfflineBanner.jsx';
import DemoBanner from '../components/DemoBanner.jsx';
import DomeShutter from '../features/fx/DomeShutter.jsx';
import Spinner from '../components/Spinner.jsx';
import '../pages/AuthPages.css';

/** Full-screen sky shared by Log in and Sign up; the forms swap inside it. */
export default function AuthLayout() {
  return (
    <>
      <DemoBanner />
      <AuthSky>
        <Suspense fallback={<div className="auth-card auth-card--loading"><Spinner label="Loading" /></div>}>
          <Outlet />
        </Suspense>
      </AuthSky>
      <OfflineBanner />
      <DomeShutter />
    </>
  );
}
