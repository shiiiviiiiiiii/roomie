import { useEffect, useRef, useState } from 'react';
import { createMap, L } from '../lib/leaflet';
import PlaceSearch from './PlaceSearch';
import { Field } from './ui';

const CITY_CENTRES = {
  Mumbai: [19.076, 72.8777],
  Hyderabad: [17.385, 78.4867],
  Bangalore: [12.9716, 77.5946],
  Pune: [18.5204, 73.8567],
  'Delhi NCR': [28.6139, 77.209],
};
const INDIA = [20.5937, 78.9629];

// Drop a pin by searching, tapping the map or dragging the pin.
export default function LocationPicker({ label, city, lat, lng, onPick, note }) {
  const ref = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const [searchText, setSearchText] = useState('');
  const pick = (p) => onPickRef.current(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)));

  useEffect(() => {
    const placed = lat != null && lng != null;
    const map = createMap(ref.current, placed ? [lat, lng] : CITY_CENTRES[city] || INDIA, placed ? 14 : city ? 12 : 4);
    map.on('click', (e) => pick(e.latlng));
    mapRef.current = map;
    return () => { map.remove(); markerRef.current = null; };
  }, []);

  // Follow the city while there is no pin to look at.
  useEffect(() => {
    if (lat == null && CITY_CENTRES[city]) mapRef.current.setView(CITY_CENTRES[city], 12);
  }, [city]);

  useEffect(() => {
    if (lat == null || lng == null) {
      if (markerRef.current) { markerRef.current.remove(); markerRef.current = null; }
    } else if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      const icon = L.divIcon({ className: '', html: '<span class="picker-pin"></span>', iconSize: [30, 30], iconAnchor: [15, 36] });
      const marker = L.marker([lat, lng], { icon, draggable: true, alt: 'Your pin' }).addTo(mapRef.current);
      marker.on('dragend', () => pick(marker.getLatLng()));
      markerRef.current = marker;
    }
  }, [lat, lng]);

  return (
    <div className="location-picker">
      <Field label={label}>
        <PlaceSearch
          value={searchText} onChange={setSearchText} placeholder="Search for an area or landmark"
          onSelect={(p) => { pick(p); mapRef.current.setView([p.lat, p.lng], 14); }}
        />
      </Field>
      <div ref={ref} className="map" role="region" aria-label="Map for placing your pin" />
      <p className="map-note">
        {lat != null ? 'Pin placed. Tap the map or drag the pin to move it.' : 'Search above, or tap the map to drop a pin.'}
        {note && ` ${note}`}
      </p>
    </div>
  );
}
