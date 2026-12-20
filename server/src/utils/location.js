// Listings promise "a 600 m circle, not the exact spot", so the exact pin must
// never leave the server except to the person who placed it.
//
// Snapping to a 0.005 degree grid moves a pin by at most ~400 m anywhere, so the
// home always stays inside the circle. A fixed grid, unlike random jitter, gives
// the same answer every time and so can't be averaged away by asking repeatedly.
const GRID = 0.005;

function snap(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? Number((Math.round(n / GRID) * GRID).toFixed(3)) : null;
}

const approximate = ({ lat, lng }) => ({ lat: snap(lat), lng: snap(lng) });

module.exports = { approximate };
