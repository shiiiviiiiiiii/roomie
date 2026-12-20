// Runs the real Express app against a small in-memory stand-in for Firestore and
// Firebase Auth, so the tests need no project, emulator or network.
const data = new Map(); // collection -> Map(id -> fields)
const col = (name) => data.get(name) || data.set(name, new Map()).get(name);
let nextId = 1;

const snapshot = (ref, fields) => ({
  id: ref.id, ref, exists: fields !== undefined, data: () => (fields ? { ...fields } : undefined),
});

function docRef(name, id) {
  if (String(id).includes('/')) throw new Error('document ids cannot contain a slash');
  const ref = {
    id,
    get: async () => snapshot(ref, col(name).get(id)),
    set: async (fields, { merge } = {}) => { col(name).set(id, merge ? { ...col(name).get(id), ...fields } : { ...fields }); },
    update: async (fields) => {
      if (!col(name).has(id)) throw new Error('no document to update');
      col(name).set(id, { ...col(name).get(id), ...fields });
    },
    delete: async () => { col(name).delete(id); },
  };
  return ref;
}

function query(name, tests) {
  return {
    where: (field, op, value) => {
      if (op !== '==') throw new Error(`unsupported operator ${op}`);
      return query(name, [...tests, (d) => d[field] === value]);
    },
    get: async () => {
      const docs = [...col(name)].filter(([, d]) => tests.every((t) => t(d))).map(([id, d]) => snapshot(docRef(name, id), d));
      return { docs, size: docs.length, empty: docs.length === 0 };
    },
  };
}

const db = {
  collection: (name) => ({
    ...query(name, []),
    doc: (id) => docRef(name, id),
    add: async (fields) => { const ref = docRef(name, `auto${nextId++}`); await ref.set(fields); return ref; },
  }),
  getAll: (...refs) => Promise.all(refs.map((r) => r.get())),
  batch: () => {
    const jobs = [];
    return { update: (ref, fields) => jobs.push(() => ref.update(fields)), commit: async () => { for (const j of jobs) await j(); } };
  },
};

// A test token is simply "token-<uid>".
const admin = {
  auth: () => ({
    verifyIdToken: async (token) => {
      if (!token.startsWith('token-')) throw new Error('bad token');
      const uid = token.slice(6);
      return { uid, email: `${uid}@example.test`, name: uid };
    },
  }),
};

const firebasePath = require.resolve('../src/firebase');
require.cache[firebasePath] = { id: firebasePath, filename: firebasePath, loaded: true, exports: { admin, db } };

const app = require('../src/index');

let server;
const start = () => new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
const stop = () => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); });

async function call(path, { method = 'GET', as, body, headers = {} } = {}) {
  const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method,
    headers: {
      ...(as ? { Authorization: `Bearer token-${as}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, body: await res.json() };
}

const PHOTO = 'https://res.cloudinary.com/demo/image/upload/room.jpg';
const PIN = { lat: 19.123456, lng: 72.876543 };

function reset() {
  data.clear();
  for (const uid of ['owner', 'guest', 'stranger']) col('users').set(uid, { name: uid, email: `${uid}@example.test`, phone: '555', role: 'user' });
  col('users').set('boss', { name: 'boss', role: 'admin' });
  col('listings').set('room', {
    user_id: 'owner', title: 'Sunny room', area: 'Powai', city: 'Mumbai', address: 'Flat 7, Secret Towers',
    ...PIN, rent: 20000, room_type: 'private_room', furnishing: 'furnished', images: [PHOTO],
    status: 'active', created_at: '2026-01-01T00:00:00.000Z',
  });
}

const newListing = (extra) => ({
  title: 'New room', city: 'Mumbai', area: 'Powai', rent: 15000,
  room_type: 'private_room', furnishing: 'furnished', images: [PHOTO], ...extra,
});

module.exports = { start, stop, reset, call, col, newListing, PIN, PHOTO };
