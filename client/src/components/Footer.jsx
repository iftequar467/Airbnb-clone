import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="space-y-1.5">
          <Link to="/" className="group inline-flex items-center" aria-label="StayNest home">
            <BrandLogo size="sm" />
          </Link>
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
          <p>&copy; {new Date().getFullYear()} StayNest</p>
          <p>Maps powered by OpenStreetMap &amp; Leaflet</p>
        </div>
      </div>
    </footer>
  );
}
