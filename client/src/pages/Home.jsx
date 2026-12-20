import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { BHK_OPTIONS, CITIES, inrShort } from '../lib/format';
import { useTitle } from '../lib/useTitle';
import { useToggleSave } from '../lib/useToggleSave';
import { COFFEE_LABEL, COFFEE_URL } from '../lib/config';
import { useAuth } from '../context/AuthContext';
import ListingCard, { ListingGridSkeleton } from '../components/ListingCard';
import { HeroPlan, PlanGlyph } from '../components/FloorPlan';
import { IconArrow } from '../components/Icons';
import { EmptyState, Field } from '../components/ui';

const SIZE_NOTES = {
  '1RK': 'One room and a kitchen',
  '1BHK': 'One bedroom, hall, kitchen',
  '2BHK': 'Two bedrooms, hall, kitchen',
  '3BHK': 'Three bedrooms, hall, kitchen',
};

// Group listings by a field -> { value: { count, from } }, `from` = lowest rent.
function summarise(listings, key) {
  const out = {};
  for (const l of listings) {
    const s = out[l[key]] || (out[l[key]] = { count: 0, from: Infinity });
    s.count += 1;
    s.from = Math.min(s.from, Number(l.rent));
  }
  return out;
}

export default function Home() {
  const [listings, setListings] = useState(null);
  const [failed, setFailed] = useState(false);
  const [complete, setComplete] = useState(false);
  const [city, setCity] = useState('');
  const [q, setQ] = useState('');
  const [maxRent, setMaxRent] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();
  useTitle();

  useEffect(() => {
    api('/api/listings?limit=200')
      .then((d) => { setListings(d.listings); setComplete(d.listings.length === d.total); })
      .catch(() => { setListings([]); setFailed(true); });
  }, []);

  const toggleSave = useToggleSave((listing, saved) =>
    setListings((xs) => xs.map((x) => (x.id === listing.id ? { ...x, is_saved: saved } : x))));

  const submit = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (city) p.set('city', city);
    if (q) p.set('q', q);
    if (maxRent) p.set('max_rent', maxRent);
    navigate(`/search?${p.toString()}`);
  };

  // Counts and lowest rents are only shown when we hold every active listing.
  const [byCity, byType] = useMemo(() => {
    const rows = complete ? listings : [];
    return [summarise(rows, 'city'), summarise(rows, 'room_type')];
  }, [listings, complete]);
  const roomFrom = Object.fromEntries(
    Object.entries(byType).map(([k, v]) => [k, `from ${inrShort(v.from)} a month`]));

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <h1><span>Find your room.</span> <span>Find your people.</span></h1>
            <p>Rooms, flatmates and flatshares across five Indian cities, posted by real people, not brokers.</p>
          </div>
          <HeroPlan from={roomFrom} />
        </div>
      </section>

      <div className="container">
        <form className="searchbar" onSubmit={submit} role="search">
          <Field label="Where">
            <input className="input" placeholder="Area or keyword" value={q} onChange={(e) => setQ(e.target.value)} />
          </Field>
          <Field label="City">
            <select className="select" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">All cities</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Budget">
            <select className="select" value={maxRent} onChange={(e) => setMaxRent(e.target.value)}>
              <option value="">Any budget</option>
              {[10000, 15000, 20000, 30000].map((v) => <option key={v} value={v}>Under {inrShort(v)}</option>)}
            </select>
          </Field>
          <button className="btn" type="submit">Search</button>
        </form>

        <section className="section">
          <div className="section-head">
            <h2>Fresh listings</h2>
            <Link to="/search" className="text-link">View all</Link>
          </div>
          {listings === null && <ListingGridSkeleton />}
          {listings && listings.length > 0 && (
            <div className="listing-grid">
              {listings.slice(0, 8).map((l) => <ListingCard key={l.id} listing={l} onToggleSave={toggleSave} />)}
            </div>
          )}
          {listings && listings.length === 0 && (failed
            ? <EmptyState title="Listings could not be loaded">Check your connection and refresh the page.</EmptyState>
            : <EmptyState title="No listings yet">Be the first to post a room.</EmptyState>)}
        </section>

        <section className="section">
          <div className="section-head"><h2>Pick a city</h2></div>
          <div className="city-list">
            {CITIES.map((c) => (
              <Link key={c} to={`/search?city=${encodeURIComponent(c)}`} className="city-row">
                <span className="city-name">{c}</span>
                <span className="muted">{byCity[c] ? `${byCity[c].count} ${byCity[c].count === 1 ? 'home' : 'homes'}` : ''}</span>
                <span>{byCity[c] ? `from ${inrShort(byCity[c].from)}` : ''}</span>
                <IconArrow size={26} />
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head"><h2>How much space do you need?</h2></div>
          <div className="size-grid">
            {BHK_OPTIONS.map((b) => (
              <Link key={b} to={`/search?bhk=${b}`} className="size-tile">
                <PlanGlyph bhk={b} size={130} />
                <strong>{b}</strong>
                <span>{SIZE_NOTES[b]}</span>
              </Link>
            ))}
          </div>
        </section>

        {COFFEE_URL && (
          <section className="section support">
            <div>
              <h2>Roomie is free, forever</h2>
              <p className="muted">No commissions and no broker fees. If it helped you find a room or a flatmate, you can chip in for the running costs.</p>
            </div>
            <a className="btn btn-outline" href={COFFEE_URL} target="_blank" rel="noopener noreferrer">{COFFEE_LABEL}</a>
          </section>
        )}
      </div>

      <section className="cta">
        <div className="container cta-inner">
          <div>
            <h2>Have a spare room?</h2>
            <p>List it in about two minutes and meet your next flatmate.</p>
          </div>
          <Link to={user ? '/post' : '/signup'} className="btn btn-pista">Post a room for free</Link>
        </div>
      </section>
    </>
  );
}
