import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { timeAgo } from '../lib/format';
import { useTitle } from '../lib/useTitle';
import { useAuth } from '../context/AuthContext';
import { useFeedback } from '../context/FeedbackContext';
import { Alert, EmptyState, Loading, StatusPill } from '../components/ui';

export default function Admin() {
  const [reports, setReports] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const navigate = useNavigate();
  const isAdmin = user.role === 'admin';
  useTitle('Moderation');

  const load = () => {
    api('/api/admin/reports').then((d) => setReports(d.reports)).catch((e) => {
      if (e.message.includes('Admin')) navigate('/');
      else setError(e.message);
    });
    api('/api/admin/stats').then(setStats).catch(() => {});
  };
  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  const act = async (path, status, done) => {
    try {
      await api(path, { method: 'PATCH', body: { status } });
      toast(done);
      load();
    } catch (e) { toast(e.message, 'error'); }
  };
  const resolve = (id, status) => act(`/api/admin/reports/${id}`, status, `Report ${status}`);
  const setListingStatus = async (r, status) => {
    const hiding = status === 'hidden';
    const ok = await confirm({
      title: hiding ? 'Hide this listing?' : 'Restore this listing?',
      body: hiding ? `“${r.listing_title}” will stop appearing in search.` : `“${r.listing_title}” will appear in search again.`,
      confirmLabel: hiding ? 'Hide listing' : 'Restore listing', danger: hiding,
    });
    if (ok) act(`/api/admin/listings/${r.listing_id}/status`, status, hiding ? 'Listing hidden' : 'Listing restored');
  };

  if (!isAdmin) return <div className="container page"><EmptyState title="Admins only">This page is for Roomie moderators.</EmptyState></div>;

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <h1>Moderation</h1>
          <p>Review reported listings and take action.</p>
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
      {stats && (
        <dl className="stats">
          <div><dt>Open reports</dt><dd>{stats.open_reports}</dd></div>
          <div><dt>Listings</dt><dd>{stats.total_listings}</dd></div>
          <div><dt>Users</dt><dd>{stats.total_users}</dd></div>
        </dl>
      )}
      {!reports && !error && <Loading />}
      {reports && reports.length === 0 && <EmptyState title="No open reports">Nothing needs your attention right now.</EmptyState>}
      {reports && reports.map((r) => (
        <article key={r.id} className="report-card">
          <div>
            <p className="report-reason">{r.reason}</p>
            <p className="row-title"><Link to={`/listing/${r.listing_id}`}>{r.listing_title || 'Deleted listing'}</Link></p>
            <p className="row-meta">
              {r.listing_city} · reported by {r.reporter_name} {timeAgo(r.created_at)}{' '}
              {r.listing_status && r.listing_status !== 'active' && <StatusPill status={r.listing_status} />}
            </p>
            {r.details && <blockquote>{r.details}</blockquote>}
          </div>
          <div className="row-end">
            {r.listing_status === 'active'
              ? <button className="btn btn-sm btn-danger" onClick={() => setListingStatus(r, 'hidden')}>Hide listing</button>
              : <button className="btn btn-sm btn-outline" onClick={() => setListingStatus(r, 'active')}>Restore</button>}
            <button className="btn btn-sm btn-outline" onClick={() => resolve(r.id, 'dismissed')}>Dismiss</button>
            <button className="btn btn-sm" onClick={() => resolve(r.id, 'resolved')}>Resolve</button>
          </div>
        </article>
      ))}
    </div>
  );
}
