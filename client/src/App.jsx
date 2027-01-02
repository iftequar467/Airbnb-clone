import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollProgressBar from './components/ScrollProgressBar';
import BackToTopButton from './components/BackToTopButton';
import { useScrollReveal } from './hooks/useScrollReveal';
import HomePage from './pages/HomePage';

function ScrollRevealController() {
  useScrollReveal();
  return null;
}

const ListingDetailPage = lazy(() => import('./pages/ListingDetailPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const TripsPage = lazy(() => import('./pages/TripsPage'));
const WishlistsPage = lazy(() => import('./pages/WishlistsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const HostDashboardPage = lazy(() => import('./pages/HostDashboardPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function RouteFallback() {
  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8" aria-busy="true">
      <div className="h-8 w-1/3 rounded skeleton" />
      <div className="h-72 w-full rounded-3xl skeleton" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="h-44 rounded-2xl skeleton" />
        <div className="h-44 rounded-2xl skeleton" />
        <div className="h-44 rounded-2xl skeleton" />
      </div>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollRevealController />
      <ToastProvider>
        <AuthProvider>
          <div className="flex min-h-dvh flex-col bg-[#fcfbfa]">
            <ScrollProgressBar />
            <Navbar />
            <div className="flex-1">
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/listings/:id" element={<ListingDetailPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/trips"
                    element={
                      <ProtectedRoute>
                        <TripsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/wishlists"
                    element={
                      <ProtectedRoute>
                        <WishlistsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/host"
                    element={
                      <ProtectedRoute requireRole="host">
                        <HostDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </div>
            <Footer />
            <BackToTopButton />
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
