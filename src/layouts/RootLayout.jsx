import { Suspense, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import Footer from '../components/Footer.jsx';
import OfflineBanner from '../components/OfflineBanner.jsx';
import PwaPrompts from '../components/PwaPrompts.jsx';
import DomeShutter from '../features/fx/DomeShutter.jsx';
import ConstellationTrail from '../features/fx/ConstellationTrail.jsx';
import PageSky from '../features/fx/PageSky.jsx';
import { PageLoader } from '../components/States.jsx';

/** Shared layout for every page except sign-in: navigation, footer, connection and install messages. */
export default function RootLayout() {
  const { pathname } = useLocation();
  const home = pathname === '/';
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const mainRef = useRef(null);
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      {!home && <PageSky />}
      <div className={home ? 'top-overlay' : undefined}>
        <Nav overlay={home} />
      </div>
      <main id="main" tabIndex={-1} ref={mainRef} className="has-margin-trail">
        <ConstellationTrail rootRef={mainRef} routeKey={pathname} />
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <OfflineBanner />
      <DomeShutter />
      <PwaPrompts />
    </>
  );
}
