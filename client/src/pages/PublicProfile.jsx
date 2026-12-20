import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { useTitle } from '../lib/useTitle';
import { useToggleSave } from '../lib/useToggleSave';
import ListingCard from '../components/ListingCard';
import { Avatar, EmptyState, Loading } from '../components/ui';

// What other people see: public fields and active listings. Email and phone
// are never sent here; contact goes through in-app chat.
export default function PublicProfile() {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [listings, setListings] = useState([]);
  const [error, setError] = useState('');
  useTitle(user?.name);

  useEffect(() => {
    let stale = false;
    setUser(null); setError('');
    api(`/api/users/${id}`)
      .then((d) => { if (!stale) { setUser(d.user); setListings(d.listings); } })
      .catch((e) => { if (!stale) setError(e.message); });
    return () => { stale = true; };
  }, [id]);

  const toggleSave = useToggleSave((listing, saved) =>
    setListings((xs) => xs.map((x) => (x.id === listing.id ? { ...x, is_saved: saved } : x))));

  if (error) {
    return (
      <div className="container page">
        <EmptyState title="Profile not found" action={<Link to="/search" className="btn">Browse rooms</Link>}>{error}</EmptyState>
      </div>
    );
  }
  if (!user) return <div className="container"><Loading /></div>;

  return (
    <div className="container page profile">
      <aside className="profile-card">
        <Avatar name={user.name} src={user.avatar_url} size="lg" />
        <h1>{user.name}</h1>
        {user.occupation && <p>{user.occupation}</p>}
        {user.created_at && <p className="muted">On Roomie since {formatDate(user.created_at)}</p>}
        <p className="bio">{user.bio || 'No introduction yet.'}</p>
        <p className="muted">Contact details stay private. Open a listing to start a chat.</p>
      </aside>
      <section>
        <div className="section-head"><h2>{listings.length ? 'Rooms they are offering' : 'Rooms'}</h2></div>
        {listings.length
          ? <div className="listing-grid">{listings.map((l) => <ListingCard key={l.id} listing={l} onToggleSave={toggleSave} />)}</div>
          : <p className="muted">No active listings right now.</p>}
      </section>
    </div>
  );
}
