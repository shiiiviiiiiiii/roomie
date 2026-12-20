import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FeedbackProvider } from './context/FeedbackContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import CookieConsent from './components/CookieConsent';
import { Loading } from './components/ui';
import Home from './pages/Home';
import Browse from './pages/Browse';
import ListingDetail from './pages/ListingDetail';
import PostRoom from './pages/PostRoom';
import Dashboard from './pages/Dashboard';
import Chats from './pages/Chats';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Profile from './pages/Profile';
import PublicProfile from './pages/PublicProfile';
import Onboarding from './pages/Onboarding';
import Notifications from './pages/Notifications';
import Admin from './pages/Admin';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Cookies from './pages/Cookies';
import NotFound from './pages/NotFound';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container"><Loading /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Guard({ children }) {
  const { pathname } = useLocation();
  return <ErrorBoundary routeKey={pathname}>{children}</ErrorBoundary>;
}

const guarded = (page) => <RequireAuth>{page}</RequireAuth>;

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FeedbackProvider>
          <ScrollToTop />
          <a className="skip-link" href="#main">Skip to content</a>
          <Navbar />
          <main id="main">
            <Guard><Routes>
              <Route path="/" element={<Home />} />
              <Route path="/search" element={<Browse />} />
              <Route path="/listing/:id" element={<ListingDetail />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/post" element={guarded(<PostRoom />)} />
              <Route path="/dashboard" element={guarded(<Dashboard />)} />
              <Route path="/chats" element={guarded(<Chats />)} />
              <Route path="/chats/:id" element={guarded(<Chats />)} />
              <Route path="/notifications" element={guarded(<Notifications />)} />
              <Route path="/profile" element={guarded(<Profile />)} />
              <Route path="/u/:id" element={<PublicProfile />} />
              <Route path="/welcome" element={guarded(<Onboarding />)} />
              <Route path="/admin" element={guarded(<Admin />)} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/cookies" element={<Cookies />} />
              <Route path="*" element={<NotFound />} />
            </Routes></Guard>
          </main>
          <Footer />
          <CookieConsent />
        </FeedbackProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
