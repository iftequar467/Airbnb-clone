import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { wishlistService } from '../services/wishlistService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import ListingCard from '../components/ListingCard';
import ListingSkeleton from '../components/ListingSkeleton';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';

export default function WishlistsPage() {
  useDocumentTitle('Wishlists');
  const navigate = useNavigate();
  const { wishlistIds } = useAuth();

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await wishlistService.getWishlist();
      setListings(data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load your saved stays.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  // Keep UI instantly in sync if user un-saves from card
  const visibleListings = listings.filter((item) => wishlistIds.has(item._id));

  return (
    <main id="main-content" className="animate-page-enter mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div data-reveal="up">
        <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900">Wishlists</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Your saved stays for upcoming getaways and inspiration.
        </p>
      </div>

      {error ? (
        <ErrorState title="Could not load wishlists" message={error} onRetry={loadWishlist} />
      ) : loading ? (
        <ListingSkeleton count={4} />
      ) : visibleListings.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No saved stays yet"
          description="Tap the heart icon on any stay while browsing to save it here for later."
          actionLabel="Explore stays"
          onAction={() => navigate('/')}
        />
      ) : (
        <div className="listings-grid">
          {visibleListings.map((listing, idx) => (
            <div
              key={listing._id}
              data-reveal="up"
              style={{ '--reveal-delay': `${Math.min(idx, 8) * 55}ms` }}
            >
              <ListingCard listing={listing} />
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
