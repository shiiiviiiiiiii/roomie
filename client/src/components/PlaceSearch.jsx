import { useEffect, useId, useRef, useState } from 'react';
import { IconPin } from './Icons';

// Free place lookup (OpenStreetMap Nominatim), limited to India. No API key.
export async function searchPlaces(query, limit = 5) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=${limit}&countrycodes=in&q=${encodeURIComponent(query)}`,
    { headers: { Accept: 'application/json' } },
  );
  if (!res.ok) throw new Error('Place search failed. Try again in a moment.');
  return (await res.json()).map((p) => ({
    lat: Number(p.lat),
    lng: Number(p.lon),
    name: p.display_name.split(',').slice(0, 3).join(','),
    full: p.display_name,
  }));
}

// Text box with place suggestions. onSelect receives { lat, lng, name }.
// Extra props (id, aria-describedby) go to the input, so it works in <Field>.
export default function PlaceSearch({ value, onChange, onSelect, ...inputProps }) {
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const [status, setStatus] = useState('');
  const boxRef = useRef(null);
  const timer = useRef(null);
  const requestId = useRef(0);
  const listId = useId();

  const cancel = () => { clearTimeout(timer.current); requestId.current += 1; };
  useEffect(() => cancel, []);

  useEffect(() => {
    const onDoc = (e) => { if (!boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const search = async (q) => {
    cancel();
    const id = requestId.current;
    setStatus('Searching…');
    try {
      const found = await searchPlaces(q);
      if (id !== requestId.current) return null;
      setResults(found); setHighlight(-1); setOpen(found.length > 0);
      setStatus(found.length ? '' : 'No place found. Try a nearby landmark.');
      return found;
    } catch {
      if (id === requestId.current) { setResults([]); setStatus('Place search is not responding. Try again in a moment.'); }
      return null;
    }
  };

  // Waits for a pause in typing (Nominatim allows about one request a second).
  const type = (text) => {
    onChange(text);
    cancel(); setStatus(''); setOpen(false); setResults([]);
    const q = text.trim();
    if (q.length >= 3) timer.current = setTimeout(() => search(q), 450);
  };

  const pick = (p) => {
    cancel();
    setOpen(false); setResults([]); setStatus('');
    onChange(p.name);
    onSelect(p);
  };

  const onKeyDown = async (e) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // picks a place; must not submit the form around it
      if (results.length) pick(results[Math.max(highlight, 0)]);
      else if (value.trim()) {
        const found = await search(value.trim());
        if (found && found.length) pick(found[0]);
      }
    } else if (e.key === 'Escape') setOpen(false);
    else if (results.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault(); setOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setHighlight((h) => (h < 0 && step < 0 ? results.length - 1 : (h + step + results.length) % results.length));
    }
  };

  return (
    <div className="place-search" ref={boxRef}>
      <input
        className="input" value={value} autoComplete="off" role="combobox"
        aria-expanded={open} aria-autocomplete="list" aria-controls={listId}
        aria-activedescendant={open && highlight >= 0 ? `${listId}-${highlight}` : undefined}
        onChange={(e) => type(e.target.value)}
        onFocus={() => { if (results.length) setOpen(true); }}
        onKeyDown={onKeyDown}
        {...inputProps}
      />
      <ul className="place-results" id={listId} role="listbox" aria-label="Places" hidden={!open}>
        {results.map((p, i) => (
          <li
            key={`${p.lat},${p.lng},${i}`} id={`${listId}-${i}`} role="option" aria-selected={i === highlight} title={p.full}
            onMouseDown={(e) => { e.preventDefault(); pick(p); }}
            onMouseEnter={() => setHighlight(i)}
          >
            <IconPin size={18} /> <span>{p.name}</span>
          </li>
        ))}
      </ul>
      <p className="field-hint" role="status">{status}</p>
    </div>
  );
}
