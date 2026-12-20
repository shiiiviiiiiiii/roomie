import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { CITIES, BHK_OPTIONS, ROOM_TYPE_LABELS, FURNISHING_LABELS, TENANT_LABELS, inrShort } from '../lib/format';
import { useMedia } from '../lib/useMedia';
import { useTitle } from '../lib/useTitle';
import { useToggleSave } from '../lib/useToggleSave';
import ListingCard, { ListingGridSkeleton } from '../components/ListingCard';
import PlaceSearch from '../components/PlaceSearch';
import { IconClose, IconFilter, IconMenu, IconPin } from '../components/Icons';
import { ChipGroup, EmptyState, Field, Loading } from '../components/ui';

const ListingsMap = lazy(() => import('../components/ListingsMap'));

const PAGE_SIZE = 24;
const NEAR_KM = 8;
const NEAR_KEYS = ['near_lat', 'near_lng', 'near_km', 'near_label'];

// Filter key -> how its value reads on an "active filter" tag.
const FILTERS = {
  q: (v) => `“${v}”`,
  city: (v) => v,
  min_rent: (v) => `From ${inrShort(v)}`,
  max_rent: (v) => `Up to ${inrShort(v)}`,
  bhk: (v) => v,
  room_type: (v) => ROOM_TYPE_LABELS[v] || v,
  furnishing: (v) => FURNISHING_LABELS[v] || v,
  tenant_preference: (v) => TENANT_LABELS[v] || v,
};

const NO_LISTINGS = [];

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const [listings, setListings] = useState(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showMap, setShowMap] = useState(false); // narrow screens show one or the other
  const [hovered, setHovered] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState('');
  const wide = useMedia('(min-width: 1360px)');
  const requestId = useRef(0);
  const query = params.toString();
  const get = (k) => params.get(k) || '';

  // The keyword box is debounced so typing doesn't fire a request per key.
  const [keyword, setKeyword] = useState(get('q'));
  const urlKeyword = get('q');
  useEffect(() => { setKeyword(urlKeyword); }, [urlKeyword]);
  useEffect(() => {
    if (keyword === urlKeyword) return undefined;
    const t = setTimeout(() => set('q', keyword), 350);
    return () => clearTimeout(t);
  }, [keyword]);

  // "Near" is four params in the URL, so a search can be shared or reloaded.
  const near = get('near_lat') && (get('near_label') || 'the pinned place');
  const [place, setPlace] = useState(get('near_label'));
  useEffect(() => { setPlace(get('near_label')); }, [get('near_label')]);
  const setNear = (p) => {
    const next = new URLSearchParams(params);
    NEAR_KEYS.forEach((k) => next.delete(k));
    if (p) {
      next.set('near_lat', p.lat.toFixed(4)); next.set('near_lng', p.lng.toFixed(4));
      next.set('near_km', NEAR_KM); next.set('near_label', p.name);
    }
    setLocateError('');
    setParams(next, { replace: true });
  };
  const useMyLocation = () => {
    setLocateError('');
    if (!navigator.geolocation) { setLocateError('This browser cannot share your location.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setLocating(false); setNear({ lat: coords.latitude, lng: coords.longitude, name: 'your location' }); },
      () => { setLocating(false); setLocateError('Your location is not available. Check the browser permission.'); },
      { timeout: 10000 },
    );
  };

  useTitle(near ? `Rooms near ${near}` : get('city') ? `Rooms in ${get('city')}` : 'Find a room');

  const fetchPage = async (offset) => {
    const id = ++requestId.current;
    setLoading(true); setError('');
    try {
      const p = new URLSearchParams(query);
      p.set('limit', PAGE_SIZE); p.set('offset', offset);
      const d = await api(`/api/listings?${p}`);
      if (id !== requestId.current) return; // a newer search has started
      setListings((xs) => (offset ? [...xs, ...d.listings] : d.listings));
      setTotal(d.total);
    } catch (e) {
      if (id === requestId.current) setError(e.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };
  useEffect(() => { fetchPage(0); }, [query]);

  const set = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };
  const toggle = (k, v) => set(k, get(k) === v ? '' : v);
  const clearAll = () => {
    const sort = get('sort');
    setParams(sort ? { sort } : {}, { replace: true });
  };

  const toggleSave = useToggleSave((listing, saved) =>
    setListings((xs) => xs.map((x) => (x.id === listing.id ? { ...x, is_saved: saved } : x))));

  const active = Object.keys(FILTERS).filter((k) => get(k));
  const select = (k, label, anyLabel, options) => (
    <Field label={label}>
      <select className="select" value={get(k)} onChange={(e) => set(k, e.target.value)}>
        <option value="">{anyLabel}</option>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </Field>
  );
  const heading = near ? `Rooms near ${near}` : get('city') ? `Rooms in ${get('city')}` : 'Find a room';
  const activeCount = active.length + (near ? 1 : 0);
  const mapVisible = wide || showMap;
  const rents = (xs) => xs.map((v) => [v, inrShort(v)]);

  const map = (
    <Suspense fallback={<Loading label="Loading map" />}>
      <ListingsMap listings={listings || NO_LISTINGS} activeId={hovered} />
    </Suspense>
  );

  return (
    <div className="container page browse">
      <aside id="filters" className={`filters ${showFilters ? 'is-open' : ''}`} aria-label="Filters">
        <Field label="Keyword">
          <input className="input" type="search" placeholder="Area, metro, title" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </Field>
        <div>
          <Field label="Near">
            <PlaceSearch value={place} onChange={setPlace} onSelect={setNear} placeholder="Office, college, area" />
          </Field>
          <button type="button" className="text-link locate" disabled={locating} onClick={useMyLocation}>
            <IconPin size={17} /> {locating ? 'Finding you…' : 'Use my location'}
          </button>
          {locateError && <p className="field-hint" role="alert">{locateError}</p>}
        </div>
        {select('city', 'City', 'All cities', CITIES.map((c) => [c, c]))}
        <div className="filter-pair">
          {select('min_rent', 'Min rent', 'No min', rents([5000, 10000, 15000, 20000, 30000]))}
          {select('max_rent', 'Max rent', 'No max', rents([10000, 15000, 20000, 30000, 50000]))}
        </div>
        <ChipGroup label="Size" plans planSize={26} options={BHK_OPTIONS.map((b) => [b, b])} value={get('bhk')} onChange={(v) => toggle('bhk', v)} />
        {select('room_type', 'Room type', 'Any', Object.entries(ROOM_TYPE_LABELS))}
        {select('furnishing', 'Furnishing', 'Any', Object.entries(FURNISHING_LABELS))}
        {select('tenant_preference', 'Looking for', 'Any', Object.entries(TENANT_LABELS))}
      </aside>

      <section>
        <div className="results-head">
          <div>
            <h1>{heading}</h1>
            <p aria-live="polite">{listings ? `${total} ${total === 1 ? 'home' : 'homes'} ${near ? `within ${NEAR_KM} km` : 'available'}` : 'Searching…'}</p>
          </div>
          <button
            type="button" className="btn btn-outline filter-toggle" aria-expanded={showFilters} aria-controls="filters"
            onClick={() => setShowFilters(!showFilters)}
          >
            <IconFilter /> Filters{activeCount > 0 && ` (${activeCount})`}
          </button>
          {!wide && (
            <button type="button" className="btn btn-outline" onClick={() => setShowMap(!showMap)}>
              {showMap ? <><IconMenu /> List</> : <><IconPin /> Map</>}
            </button>
          )}
          <select className="select" aria-label="Sort by" value={get('sort') || 'newest'} onChange={(e) => set('sort', e.target.value)}>
            <option value="newest">{near ? 'Nearest first' : 'Newest first'}</option>
            <option value="price_asc">Rent: low to high</option>
            <option value="price_desc">Rent: high to low</option>
          </select>
        </div>

        {activeCount > 0 && (
          <div className="active-filters">
            {near && (
              <button type="button" className="tag" aria-label="Remove the place filter" onClick={() => setNear(null)}>
                Near {near} <IconClose size={15} />
              </button>
            )}
            {active.map((k) => (
              <button key={k} type="button" className="tag" aria-label={`Remove filter ${FILTERS[k](get(k))}`} onClick={() => set(k, '')}>
                {FILTERS[k](get(k))} <IconClose size={15} />
              </button>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll}>Clear all</button>
          </div>
        )}

        {error && !loading && (
          <EmptyState title="Search didn't go through" action={<button className="btn" onClick={() => fetchPage(0)}>Try again</button>}>{error}</EmptyState>
        )}
        {!error && !listings && <ListingGridSkeleton count={9} />}
        {!error && listings && listings.length === 0 && (
          <EmptyState title="No homes match those filters" action={<button className="btn" onClick={clearAll}>Clear filters</button>}>
            Try a wider budget, or remove a filter.
          </EmptyState>
        )}
        {!error && listings && listings.length > 0 && (
          <>
            {(wide || !showMap) && (
              <div className={`listing-grid ${loading ? 'is-stale' : ''}`}>
                {listings.map((l) => (
                  <div key={l.id} onMouseEnter={() => setHovered(l.id)} onMouseLeave={() => setHovered(null)}>
                    <ListingCard listing={l} onToggleSave={toggleSave} />
                  </div>
                ))}
              </div>
            )}
            {!wide && mapVisible && map}
            {listings.length < total && (
              <div className="load-more">
                <button className="btn btn-outline" disabled={loading} onClick={() => fetchPage(listings.length)}>
                  Show {Math.min(PAGE_SIZE, total - listings.length)} more
                </button>
              </div>
            )}
          </>
        )}
      </section>
      {wide && <aside className="browse-map" aria-label="Map">{map}</aside>}
    </div>
  );
}
