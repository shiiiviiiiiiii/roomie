import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { poll } from '../../lib/poll';
import { useAuth } from '../../context/AuthContext';
import { useFeedback } from '../../context/FeedbackContext';
import { IconBell, IconClose, IconMenu, IconPlus } from '../Icons';
import { LogoMark } from '../FloorPlan';
import { Avatar } from '../ui';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const { notify } = useFeedback();
  const seen = useRef(null); // alert ids already known; null until the first load
  const path = useRef(pathname);
  path.current = pathname;

  const userId = user && user.id;

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!userId) { setUnread(0); return undefined; }
    seen.current = null;
    const load = () => api('/api/notifications', { noCache: true }).then((d) => {
      setUnread(d.unread_count);
      const list = d.notifications || [];
      // Pop up alerts that arrived since the last check, except about this page.
      if (seen.current) {
        list.filter((n) => !seen.current.has(n.id) && n.link !== path.current).reverse().forEach(notify);
      }
      seen.current = new Set(list.map((n) => n.id));
    }).catch(() => {});
    load();
    const stop = poll(load, 30000);
    window.addEventListener('roomie:notifications-read', load);
    return () => { stop(); window.removeEventListener('roomie:notifications-read', load); };
  }, [userId, notify]);

  const signOut = async () => { await logout(); navigate('/'); };

  return (
    <header className={`navbar ${pathname === '/' ? 'on-hero' : ''}`}>
      <div className="navbar-inner">
        <Link to="/" className="logo" aria-label="Roomie home"><LogoMark /> Roomie</Link>

        <nav id="site-nav" className={`nav-links ${open ? 'is-open' : ''}`} aria-label="Main">
          <NavLink to="/search">Find a room</NavLink>
          {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          {user && <NavLink to="/chats">Chats</NavLink>}
          {user && user.role === 'admin' && <NavLink to="/admin">Moderation</NavLink>}
          {user && <NavLink to="/profile" className="nav-mobile-only">Profile</NavLink>}
          {user
            ? <button type="button" className="nav-text-btn" onClick={signOut}>Log out</button>
            : <NavLink to="/login">Log in</NavLink>}
        </nav>

        <div className="nav-right">
          {user && (
            <Link to="/notifications" className="icon-btn" aria-label={unread ? `Alerts, ${unread} unread` : 'Alerts'}>
              <IconBell />
              {unread > 0 && <span className="badge-count">{unread > 9 ? '9+' : unread}</span>}
            </Link>
          )}
          {user && <Link to="/profile" className="nav-avatar" aria-label="Your profile"><Avatar name={user.name} src={user.avatar_url} /></Link>}
          <Link to={user ? '/post' : '/signup'} className="btn btn-sm">
            {user ? <><IconPlus size={16} /> Post a room</> : 'Sign up'}
          </Link>
          <button
            type="button" className="icon-btn nav-toggle" aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}
          >
            {open ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </div>
    </header>
  );
}
