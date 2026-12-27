import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Menu,
  X,
  User,
  Heart,
  Briefcase,
  LayoutDashboard,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const { user, isAuthenticated, isHost, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    showToast('Signed out successfully.', 'info');
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-full px-3.5 py-2 text-sm font-medium transition ${
      isActive ? 'bg-neutral-100 text-neutral-900 font-semibold' : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2"
          aria-label="StayNest home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
            <Home className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-brand">staynest</span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Explore
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/trips" className={navLinkClass}>
                Trips
              </NavLink>
              <NavLink to="/wishlists" className={navLinkClass}>
                Wishlists
              </NavLink>
            </>
          )}
          {isHost && (
            <NavLink to="/host" className={navLinkClass}>
              Host Dashboard
            </NavLink>
          )}
        </nav>

        <div className="relative flex items-center gap-2" ref={menuRef}>
          {isAuthenticated && isHost && (
            <Link
              to="/host"
              className="hidden rounded-full px-3.5 py-2 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-100 sm:inline-block"
            >
              Manage stays
            </Link>
          )}

          {!isAuthenticated ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-100"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark"
              >
                Sign up
              </Link>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="account-menu"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-neutral-300 bg-white px-2.5 py-1.5 text-neutral-800 shadow-xs transition hover:shadow-md"
          >
            {menuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
            {isAuthenticated && user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="h-7 w-7 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-800 text-xs font-semibold text-white">
                {isAuthenticated ? user?.name?.charAt(0).toUpperCase() : <User className="h-4 w-4" aria-hidden="true" />}
              </span>
            )}
          </button>

          {menuOpen && (
            <div
              id="account-menu"
              className="absolute top-[calc(100%+0.5rem)] right-0 z-50 w-64 overflow-hidden rounded-2xl border border-neutral-200 bg-white py-2 shadow-xl animate-fade-in"
            >
              {isAuthenticated ? (
                <>
                  <div className="border-b border-neutral-100 px-4 py-2.5">
                    <p className="truncate text-sm font-bold text-neutral-900">{user.name}</p>
                    <p className="truncate text-xs text-neutral-500">{user.email}</p>
                    <span className="mt-1.5 inline-flex items-center rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-dark">
                      {user.role}
                    </span>
                  </div>
                  <div className="py-1">
                    <Link
                      to="/"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-800 hover:bg-neutral-50 md:hidden"
                    >
                      <Home className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                      Explore stays
                    </Link>
                    <Link
                      to="/trips"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-800 hover:bg-neutral-50"
                    >
                      <Briefcase className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                      My Trips
                    </Link>
                    <Link
                      to="/wishlists"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-800 hover:bg-neutral-50"
                    >
                      <Heart className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                      Wishlists
                    </Link>
                    {isHost && (
                      <Link
                        to="/host"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-800 hover:bg-neutral-50"
                      >
                        <LayoutDashboard className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                        Host Dashboard
                      </Link>
                    )}
                  </div>
                  <div className="border-t border-neutral-100 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-1">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50"
                  >
                    Create an account
                  </Link>
                  <div className="my-1 border-t border-neutral-100" />
                  <Link
                    to="/"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50"
                  >
                    Explore stays
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
