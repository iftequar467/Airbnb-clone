import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="space-y-1.5">
          <Link to="/" className="inline-flex items-center gap-2 text-brand">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-white">
              <Home className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-extrabold tracking-tight text-neutral-900">StayNest</span>
          </Link>
          <p className="text-sm text-neutral-600">
            Full-stack Airbnb-style listings and booking platform built with React, Express, MongoDB, JWT, and Leaflet.
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-neutral-600">
          <Link to="/" className="transition hover:text-neutral-900">
            Explore stays
          </Link>
          <Link to="/trips" className="transition hover:text-neutral-900">
            My trips
          </Link>
          <Link to="/wishlists" className="transition hover:text-neutral-900">
            Wishlists
          </Link>
          <Link to="/host" className="transition hover:text-neutral-900">
            Host dashboard
          </Link>
        </nav>
      </div>
      <div className="border-t border-neutral-200">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-neutral-500 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} StayNest. SapphireIQ Full Stack Capstone Project.</p>
          <p>Maps powered by OpenStreetMap &amp; Leaflet</p>
        </div>
      </div>
    </footer>
  );
}
