import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authService } from '../services/authService';
import { wishlistService } from '../services/wishlistService';
import { getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState(() => new Set());

  const syncWishlistFromUser = useCallback((nextUser) => {
    const ids = (nextUser?.wishlist || []).map((entry) =>
      typeof entry === 'string' ? entry : entry._id
    );
    setWishlistIds(new Set(ids));
  }, []);

  useEffect(() => {
    let active = true;
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return undefined;
    }

    authService
      .getMe()
      .then((me) => {
        if (!active) return;
        setUser(me);
        syncWishlistFromUser(me);
      })
      .catch(() => {
        if (!active) return;
        setStoredToken(null);
        setUser(null);
        setWishlistIds(new Set());
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [syncWishlistFromUser]);

  const login = useCallback(
    async (credentials) => {
      const result = await authService.login(credentials);
      setStoredToken(result.token);
      setUser(result.user);
      syncWishlistFromUser(result.user);
      return result.user;
    },
    [syncWishlistFromUser]
  );

  const register = useCallback(
    async (payload) => {
      const result = await authService.register(payload);
      setStoredToken(result.token);
      setUser(result.user);
      syncWishlistFromUser(result.user);
      return result.user;
    },
    [syncWishlistFromUser]
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setWishlistIds(new Set());
  }, []);

  const toggleWishlist = useCallback(
    async (listingId) => {
      const result = await wishlistService.toggleWishlist(listingId);
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (result.saved) next.add(listingId);
        else next.delete(listingId);
        return next;
      });
      return result.saved;
    },
    []
  );

  const value = useMemo(
    () => ({
      user,
      authLoading,
      isAuthenticated: Boolean(user),
      isHost: user?.role === 'host',
      wishlistIds,
      login,
      register,
      logout,
      toggleWishlist,
    }),
    [user, authLoading, wishlistIds, login, register, logout, toggleWishlist]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
