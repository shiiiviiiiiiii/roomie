const path = require('path');
// Load the repo-root .env so a single file serves server + client
// (dotenv's default would only look in the current working directory).
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const fs = require('fs');

// Firebase Admin SDK (Auth / Firestore / Storage). Boots without credentials
// too — enough for the emulator suite; real calls fail loudly without them.
require('./firebase');

const app = express();
const PORT = process.env.PORT || 4000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Don't advertise the framework — minor fingerprinting reduction.
app.disable('x-powered-by');
app.set('trust proxy', 1);


// ---------------------------------------------------------------------------
// Security headers (helmet). On Netlify the pages get theirs from netlify.toml,
// so change the content security policy in both places.
// CSP notes / deliberate choices:
// - script-src 'self' plus apis.google.com, which Firebase loads for Google
//   sign-in. The Vite production build emits external JS bundles with no
//   inline <script> tags, so 'unsafe-inline' is not needed. (During `vite dev`, React fast-refresh injects inline
//   scripts — dev only; CSP is enforced by this server in production.)
// - style-src allows 'unsafe-inline': React sets element styles through the
//   `style` attribute at runtime, which CSP blocks without it. Fonts
//   are bundled with the client.
// - frame-src: Firebase's hidden sign-in frame on the project's auth domain.
// - crossOriginOpenerPolicy allows popups, so the Google window can report
//   back to the page.
// - img-src allows Leaflet's OpenStreetMap tile hosts, data:/blob: for
//   inline/pasted images, and Firebase Storage hosts (listing photos now
//   live in Cloud Storage, not on local disk).
// - connect-src allows the Firebase/Google endpoints used by the Firebase
//   web SDK (Auth; Firestore/Storage are server-side only here), plus the
//   local Firebase Emulator Suite ports for development.
// ---------------------------------------------------------------------------
const EMULATOR_HOSTS = [
  'http://127.0.0.1:9099', // Auth emulator
  'http://127.0.0.1:8080', // Firestore emulator
  'http://127.0.0.1:9199', // Storage emulator
];
const AUTH_DOMAIN = process.env.VITE_FIREBASE_AUTH_DOMAIN;
app.use(helmet({
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://apis.google.com'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      fontSrc: ["'self'"],
      frameSrc: [
        "'self'", 'https://*.firebaseapp.com', 'http://127.0.0.1:9099',
        ...(AUTH_DOMAIN ? [`https://${AUTH_DOMAIN}`] : []),
      ],
      imgSrc: [
        "'self'", 'data:', 'blob:', 'https://*.tile.openstreetmap.org',
        'https://storage.googleapis.com', 'https://firebasestorage.googleapis.com',
        // Seeded demo photos (picsum.photos in older seeds).
        'https://images.unsplash.com', 'https://picsum.photos', 'https://fastly.picsum.photos',
        'https://res.cloudinary.com',
        'http://127.0.0.1:9199',
      ],
      connectSrc: [
        "'self'",
        'https://*.googleapis.com',
        'https://*.firebaseio.com',
        'https://*.firebaseapp.com',
        'https://nominatim.openstreetmap.org', // place search
        ...EMULATOR_HOSTS,
      ],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  },
}));

// CORS allowlist from env (comma-separated). Same-origin requests carry no
// Origin header and are always allowed.
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:4000')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    return cb(new Error('CORS origin not allowed'));
  },
}));

app.use(express.json({ limit: '2mb' }));

// ---------------------------------------------------------------------------
// Rate limiting (per IP, per 15 minutes)
// Reads get a high ceiling: one page makes several, and open chats poll.
// Writes are limited much harder, profile changes hardest of all.
// ---------------------------------------------------------------------------
const isRead = (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
const limit = (max, skip) => rateLimit({
  windowMs: 15 * 60 * 1000,
  max,
  skip,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests — please try again later' },
});
app.use('/api', limit(1500, (req) => !isRead(req)));
app.use('/api', limit(150, isRead));
app.use('/api/auth', limit(20, isRead));

// API routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/listings', require('./routes/listings'));
app.use('/api/conversations', require('./routes/conversations'));
app.use('/api/visits', require('./routes/visits'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/admin', require('./routes/admin'));

app.get('/api/health', (_req, res) => res.json({ ok: true, app: 'roomie', time: new Date().toISOString() }));

// serve the built frontend in production
const CLIENT_DIST = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
  app.use(express.static(CLIENT_DIST));
  app.get('*', limit(1500), (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
} else {
  app.get('/', (_req, res) => res.json({
    app: 'roomie',
    note: 'API is running. Build the client (npm run build) to serve the web UI from here, or run the Vite dev server.',
  }));
}

// 404 + error handlers
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, _req, res, _next) => {
  // Log the full error server-side for debugging, but NEVER leak stack
  // traces or internals to clients — in production and development alike,
  // API consumers only ever see a generic message.
  console.error(err);
  if (err && err.message === 'CORS origin not allowed') {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  res.status(500).json({ error: 'Something went wrong' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Roomie server listening on http://localhost:${PORT}${IS_PROD ? ' (production)' : ''}`);
  });
}

module.exports = app;
