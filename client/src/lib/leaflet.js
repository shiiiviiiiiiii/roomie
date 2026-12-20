import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Leaflet is heavy, so only lazily loaded components should import this file.
export function createMap(el, center, zoom) {
  const map = L.map(el, { scrollWheelZoom: false }).setView(center, zoom);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 18,
  }).addTo(map);
  // Wheel-zoom only once the map is in use, so it doesn't trap page scrolling.
  map.on('focus', () => map.scrollWheelZoom.enable());
  map.on('blur', () => map.scrollWheelZoom.disable());
  return map;
}

export { L };
