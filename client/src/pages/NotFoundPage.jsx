import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');

  return (
    <main id="main-content" className="mx-auto flex min-h-[65dvh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="text-3xl font-extrabold text-neutral-900">Page not found</h1>
      <p className="mt-2 text-sm text-neutral-600">
        The stay or page you&apos;re looking for doesn&apos;t exist or may have been moved.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark"
      >
        Explore stays
      </Link>
    </main>
  );
}
