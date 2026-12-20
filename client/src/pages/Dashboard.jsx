import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { inr, timeAgo } from '../lib/format';
import { useTitle } from '../lib/useTitle';
import { useToggleSave } from '../lib/useToggleSave';
import { useAuth } from '../context/AuthContext';
import { useFeedback } from '../context/FeedbackContext';
import ListingCard, { ListingPhoto } from '../components/ListingCard';
import { IconTrash } from '../components/Icons';
import { EmptyState, Loading, StatusPill } from '../components/ui';

function VisitRow({ visit: v, isOwner, onStatus }) {
  const when = new Date(v.scheduled_at);
  const part = (opts) => when.toLocaleString('en-GB', opts);
  return (
    <div className="row">
      <div className={`date-block ${v.status} ${when < new Date() ? 'past' : ''}`}>
        {part({ weekday: 'short' })}<strong>{part({ day: 'numeric' })}</strong>{part({ month: 'short' })}
      </div>
      <div>
        <Link to={`/listing/${v.listing_id}`} className="row-title">{v.listing_title || 'Deleted listing'}</Link>
        <p className="row-meta">
          {part({ hour: '2-digit', minute: '2-digit' })} with {isOwner ? v.requester_name : v.owner_name}
          {v.listing_city && ` · ${v.listing_city}`}
        </p>
        {v.note && <p className="row-meta">“{v.note}”</p>}
      </div>
      <div className="row-end">
        {v.status === 'pending' && isOwner ? (
          <>
            <button className="btn btn-outline btn-sm" onClick={() => onStatus(v.id, 'declined')}>Decline</button>
            <button className="btn btn-sm" onClick={() => onStatus(v.id, 'confirmed')}>Confirm</button>
          </>
        ) : (
          <>
            <StatusPill status={v.status} />
            {v.status === 'pending' && <button className="btn btn-ghost btn-sm" onClick={() => onStatus(v.id, 'cancelled')}>Cancel</button>}
          </>
        )}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [params, setParams] = useSearchParams();
  const tab = ['saved', 'visits'].includes(params.get('tab')) ? params.get('tab') : 'listings';
  const setTab = (k) => setParams(k === 'listings' ? {} : { tab: k }, { replace: true });
  const [mine, setMine] = useState(null);
  const [saved, setSaved] = useState(null);
  const [visits, setVisits] = useState(null);
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  useTitle('Dashboard');

  const load = () => {
    const get = (path, key, setter) => api(path).then((d) => setter(d[key])).catch((e) => {
      setter((xs) => xs || []);
      toast(e.message, 'error');
    });
    get('/api/listings?mine=1&limit=100', 'listings', setMine);
    get('/api/listings/saved/mine', 'listings', setSaved);
    get('/api/visits', 'visits', setVisits);
  };
  useEffect(() => { load(); }, []);

  const toggleSave = useToggleSave((listing, isSaved) => {
    if (!isSaved) setSaved((xs) => xs.filter((x) => x.id !== listing.id));
  });

  const del = async (l) => {
    const ok = await confirm({
      title: 'Delete this listing?', body: `“${l.title}” will be removed permanently.`, confirmLabel: 'Delete listing', danger: true,
    });
    if (!ok) return;
    try {
      await api(`/api/listings/${l.id}`, { method: 'DELETE' });
      toast('Listing deleted');
      load();
    } catch (e) { toast(e.message, 'error'); }
  };

  const setVisitStatus = async (id, status) => {
    try {
      await api(`/api/visits/${id}`, { method: 'PATCH', body: { status } });
      toast(`Visit ${status}`);
      load();
    } catch (e) { toast(e.message, 'error'); }
  };

  const TABS = [['listings', 'My listings', mine], ['saved', 'Saved homes', saved], ['visits', 'Visits', visits]];
  const current = TABS.find(([k]) => k === tab)[2];

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, {user.name}.</p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map(([k, label, rows]) => (
          <button key={k} id={`tab-${k}`} role="tab" aria-selected={tab === k} aria-controls="tab-panel" className="tab" onClick={() => setTab(k)}>
            {label} {rows && <span>{rows.length}</span>}
          </button>
        ))}
      </div>

      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {!current && <Loading />}

        {tab === 'listings' && mine && (mine.length === 0
          ? <EmptyState title="No listings yet" bhk="2BHK" action={<Link to="/post" className="btn">Post a room</Link>}>Post your first room to get started.</EmptyState>
          : (
            <div className="rows">
              {mine.map((l) => (
                <div key={l.id} className="row">
                  <Link to={`/listing/${l.id}`} className="row-photo" tabIndex={-1} aria-hidden="true"><ListingPhoto listing={l} /></Link>
                  <div>
                    <Link to={`/listing/${l.id}`} className="row-title">{l.title}</Link>
                    <p className="row-meta">{l.area}, {l.city} · posted {timeAgo(l.created_at)}</p>
                    <p className="row-price">{inr(l.rent)}</p>
                  </div>
                  <div className="row-end">
                    <button className="btn btn-ghost btn-sm" aria-label={`Delete ${l.title}`} onClick={() => del(l)}><IconTrash size={18} /> Delete</button>
                  </div>
                </div>
              ))}
            </div>
          ))}

        {tab === 'saved' && saved && (saved.length === 0
          ? <EmptyState title="No saved homes" bhk="1BHK" action={<Link to="/search" className="btn">Browse rooms</Link>}>Tap the heart on any listing to keep it here.</EmptyState>
          : <div className="listing-grid">{saved.map((l) => <ListingCard key={l.id} listing={l} onToggleSave={toggleSave} />)}</div>)}

        {tab === 'visits' && visits && (visits.length === 0
          ? <EmptyState title="No visits scheduled" action={<Link to="/search" className="btn">Browse rooms</Link>}>Request a visit from any listing page.</EmptyState>
          : <div className="rows">{visits.map((v) => <VisitRow key={v.id} visit={v} isOwner={v.owner_id === user.id} onStatus={setVisitStatus} />)}</div>)}
      </div>
    </div>
  );
}
