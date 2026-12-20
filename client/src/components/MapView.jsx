import { useEffect, useRef } from 'react';
import { createMap, L } from '../lib/leaflet';

// Approximate location map: renders a radius circle instead of an exact pin,
// so the precise address stays private until the owner shares it.
export default function MapView({ lat, lng, label }) {
  const ref = useRef(null);

  useEffect(() => {
    if (lat == null || lng == null) return undefined;
    const map = createMap(ref.current, [lat, lng], 14);
    L.circle([lat, lng], {
      radius: 600, color: '#43173b', fillColor: '#43173b', fillOpacity: 0.16, weight: 2,
    }).addTo(map);
    return () => map.remove();
  }, [lat, lng]);

  if (lat == null || lng == null) {
    return <p className="map-note">Location map not available for this listing.</p>;
  }
  return (
    <>
      <div ref={ref} className="map" />
      <p className="map-note">
        Approximate location{label ? `: ${label}` : ''}. The exact address is shared by the owner over chat.
      </p>
    </>
  );
}
