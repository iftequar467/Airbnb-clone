import { Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requireRole }) {
  const { isAuthenticated, user, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="mx-auto flex min-h-[50dvh] max-w-7xl items-center justify-center px-4">
        <div className="flex items-center gap-3 text-sm font-medium text-neutral-600">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-brand" />
          Checking your session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requireRole && user?.role !== requireRole) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-neutral-900">Host access required</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Your current account is registered as a <strong>{user?.role}</strong>. Sign in with a host
          account to manage properties and view host reservations.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
        >
          Back to stays
        </Link>
      </div>
    );
  }

  return children;
}
