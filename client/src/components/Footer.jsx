import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { isAuthenticated, isHost } = useAuth();

  return (
    <footer
      data-reveal="fade"
      className="relative mt-20 overflow-hidden bg-[#121215] text-neutral-300"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-64 w-64 rounded-full bg-[#ff385c]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -bottom-24 h-64 w-64 rounded-full bg-[#ffe6b8]/10 blur-3xl"
      />

      <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="space-y-2">
          <Link to="/" className="group inline-flex items-center" aria-label="StayNest home">
            <BrandLogo size="md" tone="dark" />
          </Link>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-2.5 text-sm font-medium text-neutral-300">
          <Link to="/" className="transition hover:text-white">
            Explore stays
          </Link>
          {isAuthenticated ? (
            <>
              <Link to="/trips" className="transition hover:text-white">
                My trips
              </Link>
              <Link to="/wishlists" className="transition hover:text-white">
                Wishlists
              </Link>
              <Link to="/profile" className="transition hover:text-white">
                Profile
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="transition hover:text-white">
                Sign in
              </Link>
              <Link to="/register" className="transition hover:text-white">
                Create account
              </Link>
            </>
          )}
          {isHost && (
            <Link to="/host" className="transition hover:text-white">
              Host dashboard
            </Link>
          )}
        </nav>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-neutral-400 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} StayNest</p>
          <p>Maps powered by OpenStreetMap &amp; Leaflet</p>
        </div>
      </div>
    </footer>
  );
}
