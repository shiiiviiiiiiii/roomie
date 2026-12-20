const { before, after, beforeEach, test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, reset, call, col, newListing, PIN } = require('./helpers');

before(start);
after(stop);
beforeEach(reset);

const isExact = (l) => l.lat === PIN.lat && l.lng === PIN.lng;

describe('location privacy', () => {
  test('visitors and other users never get the exact pin or the address', async () => {
    for (const as of [undefined, 'guest']) {
      for (const path of ['/api/listings/room', '/api/listings', '/api/users/owner']) {
        const { body } = await call(path, { as });
        const l = body.listing || body.listings[0];
        assert.ok(l.lat != null && !isExact(l), `${path} leaked the pin`);
        assert.ok(!('address' in l), `${path} leaked the address`);
      }
    }
  });

  test('saved listings are approximate too', async () => {
    await call('/api/listings/room/save', { method: 'POST', as: 'guest' });
    const { body } = await call('/api/listings/saved/mine', { as: 'guest' });
    assert.equal(body.listings.length, 1);
    assert.ok(!isExact(body.listings[0]));
  });

  test('the owner still sees their own pin and address', async () => {
    const { body } = await call('/api/listings/room', { as: 'owner' });
    assert.ok(isExact(body.listing));
    assert.equal(body.listing.address, 'Flat 7, Secret Towers');
  });

  test('searching cannot confirm a private address', async () => {
    assert.equal((await call('/api/listings?q=secret')).body.total, 0);
    assert.equal((await call('/api/listings?q=sunny')).body.total, 1);
  });

  test('distance search measures from the public pin', async () => {
    const { lat, lng } = (await call('/api/listings/room')).body.listing;
    assert.equal((await call(`/api/listings?near_lat=${lat}&near_lng=${lng}&near_km=1`)).body.total, 1);
    assert.equal((await call('/api/listings?near_lat=28.6&near_lng=77.2&near_km=8')).body.total, 0);
  });
});

describe('who can do what', () => {
  test('private endpoints need a valid sign-in', async () => {
    for (const path of ['/api/auth/me', '/api/conversations', '/api/visits', '/api/notifications', '/api/admin/stats']) {
      assert.equal((await call(path)).status, 401, path);
      assert.equal((await call(path, { headers: { Authorization: 'Bearer forged' } })).status, 401, path);
    }
  });

  test('only the owner or an admin can change a listing', async () => {
    const edit = (as) => call('/api/listings/room', { method: 'PUT', as, body: { title: 'Changed' } });
    assert.equal((await edit('stranger')).status, 403);
    assert.equal((await edit('owner')).status, 200);
    assert.equal((await edit('boss')).status, 200);
    assert.equal((await call('/api/listings/room', { method: 'DELETE', as: 'stranger' })).status, 403);
    assert.ok(col('listings').has('room'));
  });

  test('admin endpoints refuse ordinary users', async () => {
    assert.equal((await call('/api/admin/stats', { as: 'owner' })).status, 403);
    assert.equal((await call('/api/admin/stats', { as: 'boss' })).status, 200);
  });

  test('nobody can make themselves an admin', async () => {
    await call('/api/auth/me', { method: 'PATCH', as: 'guest', body: { name: 'Guest', role: 'admin' } });
    assert.equal(col('users').get('guest').role, 'user');
  });

  test('a hidden listing is visible only to its owner and admins', async () => {
    col('listings').get('room').status = 'hidden';
    const view = async (as) => (await call('/api/listings/room', { as })).status;
    assert.equal(await view(), 404);
    assert.equal(await view('stranger'), 404);
    assert.equal(await view('owner'), 200);
    assert.equal(await view('boss'), 200);
    assert.equal((await call('/api/conversations', { method: 'POST', as: 'guest', body: { listing_id: 'room' } })).status, 404);
  });

  test('chats are readable only by the two people in them', async () => {
    const { body } = await call('/api/conversations', { method: 'POST', as: 'guest', body: { listing_id: 'room' } });
    const path = `/api/conversations/${body.conversation.id}/messages`;
    assert.equal((await call(path, { method: 'POST', as: 'guest', body: { body: 'Hi' } })).status, 201);
    assert.equal((await call(path, { as: 'owner' })).body.messages[0].body, 'Hi');
    assert.equal((await call(path, { as: 'stranger' })).status, 404);
    assert.equal((await call(path, { method: 'POST', as: 'stranger', body: { body: 'Hi' } })).status, 404);
  });

  test('only the owner confirms a visit and only the visitor cancels it', async () => {
    const { body } = await call('/api/visits', { method: 'POST', as: 'guest', body: { listing_id: 'room', scheduled_at: '2027-01-01T10:00:00Z' } });
    const set = async (as, status) => (await call(`/api/visits/${body.visit.id}`, { method: 'PATCH', as, body: { status } })).status;
    assert.equal(await set('stranger', 'confirmed'), 403);
    assert.equal(await set('guest', 'confirmed'), 403);
    assert.equal(await set('owner', 'cancelled'), 403);
    assert.equal(await set('owner', 'confirmed'), 200);
    assert.equal(await set('guest', 'cancelled'), 200);
  });

  test('public profiles leave out email and phone', async () => {
    const { user } = (await call('/api/users/owner')).body;
    assert.ok(!('email' in user) && !('phone' in user));
  });
});

describe('input checks', () => {
  test('photos are accepted only from known image hosts', async () => {
    const post = async (url) => (await call('/api/listings', { method: 'POST', as: 'guest', body: newListing({ images: [url] }) })).status;
    for (const url of ['https://tracker.example/pixel.gif', 'http://res.cloudinary.com/a.jpg', 'javascript:alert(1)', 'https://res.cloudinary.com.evil.example/a.jpg', 'https://res.cloudinary.com@evil.example/a.jpg']) {
      assert.equal(await post(url), 400, url);
    }
    assert.equal(await post('https://res.cloudinary.com/demo/a.jpg'), 201);
    assert.equal((await call('/api/auth/me', { method: 'PATCH', as: 'guest', body: { avatar_url: 'https://tracker.example/a.gif' } })).status, 400);
  });

  test('one request cannot download every listing', async () => {
    for (let i = 0; i < 130; i++) col('listings').set(`l${i}`, { status: 'active', user_id: 'owner', rent: 1, created_at: '2026' });
    assert.equal((await call('/api/listings?limit=100000')).body.listings.length, 100);
    assert.equal((await call('/api/listings')).body.listings.length, 24);
    assert.equal((await call('/api/listings?limit=-5&offset=-5')).status, 200);
  });

  test('an id cannot point at another path', async () => {
    assert.equal((await call('/api/listings/room%2Fsecret')).status, 400);
  });

  test('posting a room alerts nearby subscribers', async () => {
    Object.assign(col('users').get('stranger'), { alerts_enabled: true, alert_lat: PIN.lat, alert_lng: PIN.lng });
    const { status, body } = await call('/api/listings', { method: 'POST', as: 'guest', body: newListing(PIN) });
    assert.equal(status, 201);
    assert.ok(isExact(body.listing));
    assert.equal((await call('/api/notifications', { as: 'stranger' })).body.unread_count, 1);
  });
});

describe('responses', () => {
  test('carry security headers', async () => {
    const { headers } = await call('/api/health');
    assert.match(headers.get('content-security-policy'), /default-src 'self'/);
    assert.equal(headers.get('x-content-type-options'), 'nosniff');
    assert.equal(headers.get('x-powered-by'), null);
  });

  test('refuse other websites and never cache personal answers', async () => {
    assert.equal((await call('/api/health', { headers: { Origin: 'https://evil.example' } })).status, 403);
    assert.match((await call('/api/listings/room', { as: 'owner' })).headers.get('cache-control'), /no-store/);
  });
});
