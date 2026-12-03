import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { PageLoader } from '../components/States.jsx';

/** Only signed-in observers get through; everyone else goes to Log in and comes back afterwards. */
export default function ProtectedRoute() {
  const { user, isReady } = useAuth();
  const location = useLocation();
  if (!isReady) return <PageLoader label="Checking your account" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search, reason: 'protected' }} />;
  return <Outlet />;
}
