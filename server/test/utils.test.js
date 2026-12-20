const { test } = require('node:test');
const assert = require('node:assert/strict');
const { approximate } = require('../src/utils/location');
const { clientIp } = require('../src/utils/clientIp');

const metres = (a, b) => {
  const rad = Math.PI / 180;
  const s = Math.sin((b.lat - a.lat) * rad / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(s));
};

test('the real home is always inside the 600 m circle drawn on the map', () => {
  for (let lat = 8; lat < 36; lat += 0.0137) {
    for (const lng of [68.0012, 72.8777, 77.5946, 97.3999]) {
      const d = metres({ lat, lng }, approximate({ lat, lng }));
      assert.ok(d < 600, `${d} m at ${lat},${lng}`);
    }
  }
});

test('neighbours share one public pin', () => {
  assert.deepEqual(approximate({ lat: 19.0761, lng: 72.8771 }), approximate({ lat: 19.0759, lng: 72.8768 }));
});

test('a listing without a pin stays without one', () => {
  assert.deepEqual(approximate({ lat: null, lng: null }), { lat: null, lng: null });
  assert.deepEqual(approximate({}), { lat: null, lng: null });
});

test('rate limits use the address Netlify saw, not one the caller made up', () => {
  assert.equal(clientIp({ 'x-forwarded-for': '1.2.3.4', 'x-nf-client-connection-ip': '9.9.9.9' }), '9.9.9.9');
  assert.equal(clientIp({ 'x-forwarded-for': '1.2.3.4, 9.9.9.9' }), '9.9.9.9');
  assert.equal(clientIp({}), '127.0.0.1');
});
