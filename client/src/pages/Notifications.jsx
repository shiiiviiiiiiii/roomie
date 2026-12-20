import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { timeAgo } from '../lib/format';
import { useTitle } from '../lib/useTitle';
import { useFeedback } from '../context/FeedbackContext';
import { IconBell, IconCalendar, IconChat, IconFlag, IconHome } from '../components/Icons';
import { EmptyState, Loading } from '../components/ui';

const ICONS = { message: IconChat, visit: IconCalendar, report: IconFlag, listing_alert: IconHome };

// Tells the navbar to refresh its unread badge.
const announceRead = () => window.dispatchEvent(new Event('roomie:notifications-read'));

export default function Notifications() {
  const [notifs, setNotifs] = useState(null);
  const { toast } = useFeedback();
  useTitle('Alerts');

  useEffect(() => {
    api('/api/notifications', { noCache: true }).then((d) => setNotifs(d.notifications)).catch((e) => { setNotifs([]); toast(e.message, 'error'); });
  }, [toast]);

  const markAll = async () => {
    try {
      await api('/api/notifications/read-all', { method: 'POST' });
      setNotifs((ns) => ns.map((n) => ({ ...n, is_read: 1 })));
      announceRead();
    } catch (e) { toast(e.message, 'error'); }
  };

  const markOne = (n) => {
    if (n.is_read) return;
    setNotifs((ns) => ns.map((x) => (x.id === n.id ? { ...x, is_read: 1 } : x)));
    api(`/api/notifications/${n.id}/read`, { method: 'PATCH' }).then(announceRead).catch(() => {});
  };

  return (
    <div className="container narrow page">
      <div className="page-head">
        <h1>Alerts</h1>
        {notifs && notifs.some((n) => !n.is_read) && <button className="btn btn-outline btn-sm" onClick={markAll}>Mark all read</button>}
      </div>
      {!notifs && <Loading />}
      {notifs && notifs.length === 0 && (
        <EmptyState title="All caught up">Messages, visit updates and moderation alerts will appear here.</EmptyState>
      )}
      <div className="alerts">
        {notifs && notifs.map((n) => {
          const Icon = ICONS[n.type] || IconBell;
          return (
            <Link key={n.id} to={n.link || '/notifications'} className={`alert-row ${n.is_read ? '' : 'unread'}`} onClick={() => markOne(n)}>
              <span className="alert-icon"><Icon /></span>
              <div>
                <p className="row-title">{n.title}</p>
                {n.body && <p className="row-meta">{n.body}</p>}
              </div>
              <time className="alert-time">{timeAgo(n.created_at)}</time>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
