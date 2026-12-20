import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createMap, L } from '../lib/leaflet';
import { inrShort } from '../lib/format';
import { thumb } from '../lib/img';

// Built from DOM nodes, not an HTML string: titles are written by users.
function popupCard(l, navigate) {
  const add = (parent, tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  };
  const card = document.createElement('a');
  card.className = 'map-card';
  card.href = `/listing/${l.id}`;
  card.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    navigate(`/listing/${l.id}`);
  });
  if (l.images[0]) {
    const img = add(card, 'img');
    img.src = thumb(l.images[0], 500);
    img.alt = '';
  }
  add(card, 'strong', '', `${inrShort(l.rent)} a month`);
  add(card, 'span', 'map-card-title', l.title);
  add(card, 'span', '', `${l.area}, ${l.city}`);
  return card;
}

// Search results as rent tags on a map. Positions are approximate.
export default function ListingsMap({ listings, activeId }) {
  const ref = useRef(null);
  const mapRef = useRef(null);
  const markers = useRef(new Map());
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  useEffect(() => {
    const map = createMap(ref.current, [20.5937, 78.9629], 5);
    mapRef.current = map;
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(ref.current);
    return () => { resize.disconnect(); map.remove(); };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    markers.current = new Map();
    const layer = L.layerGroup().addTo(map);
    const placed = listings.filter((l) => l.lat != null && l.lng != null);
    placed.forEach((l) => {
      const pin = document.createElement('div');
      pin.className = 'price-pin';
      pin.textContent = inrShort(l.rent);
      const marker = L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: pin, iconSize: null }) })
        .bindPopup(() => popupCard(l, (to) => navigateRef.current(to)), { closeButton: false, minWidth: 220, maxWidth: 220, offset: [0, -30] })
        .addTo(layer);
      marker.getElement().setAttribute('aria-label', `${l.title}, ${inrShort(l.rent)} a month`);
      markers.current.set(l.id, { marker, pin });
    });
    if (placed.length) map.fitBounds(L.latLngBounds(placed.map((l) => [l.lat, l.lng])).pad(0.2), { maxZoom: 14 });
    return () => layer.remove();
  }, [listings]);

  useEffect(() => {
    const hit = markers.current.get(activeId);
    if (!hit) return undefined;
    hit.pin.classList.add('active');
    hit.marker.setZIndexOffset(1000);
    return () => { hit.pin.classList.remove('active'); hit.marker.setZIndexOffset(0); };
  }, [activeId, listings]);

  return <div ref={ref} className="map results-map" role="region" aria-label="Map of search results" />;
}
