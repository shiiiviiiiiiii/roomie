# Roomie

[![CI](https://github.com/shiiiviiiiiiii/roomie/actions/workflows/ci.yml/badge.svg)](https://github.com/shiiiviiiiiiii/roomie/actions/workflows/ci.yml)
[![Security](https://github.com/shiiiviiiiiiii/roomie/actions/workflows/security.yml/badge.svg)](https://github.com/shiiiviiiiiiii/roomie/actions/workflows/security.yml)
[![Live site check](https://github.com/shiiiviiiiiiii/roomie/actions/workflows/smoke.yml/badge.svg)](https://github.com/shiiiviiiiiiii/roomie/actions/workflows/smoke.yml)
[![Build Android APK](https://github.com/shiiiviiiiiiii/roomie/actions/workflows/build-apk.yml/badge.svg)](https://github.com/shiiiviiiiiiii/roomie/actions/workflows/build-apk.yml)

Find a room, or someone to share yours with. Roomie is a flat and flatmate marketplace for Mumbai, Hyderabad, Bangalore, Pune and Delhi NCR, with no brokers in between.

**Live site: [findyourroomie.netlify.app](https://findyourroomie.netlify.app/)**

![Roomie home page, with a floor plan showing the lowest rent for each room type](docs/screenshots/home.jpg)

## What it does

- **Search on a list and a map.** Filter by city, rent, size, furnishing and who the place suits, or find homes within 8 km of an office, a college or your own location.
- **Post a room in five steps.** Drop a pin, add photos and see the card take shape as you type.
- **Chat and book visits.** Message owners in the app and ask for a time. They confirm or decline.
- **Get alerts.** Pin the area you want and hear about new rooms within 10 km.
- **Stay private.** Listings show a 600 m circle, never the exact address. Email and phone stay hidden.
- **Moderate.** Anyone signed in can report a listing. Admins review reports and hide listings.

| Search | Listing |
|---|---|
| ![Search results beside a map of rents](docs/screenshots/search.jpg) | ![Listing page with photos and a booking panel](docs/screenshots/listing.jpg) |
| **Chat** | **Post a room** |
| ![Chat between a flat hunter and an owner](docs/screenshots/chat.jpg) | ![First step of posting a room, with a live preview](docs/screenshots/post.jpg) |

<p>
  <img src="docs/screenshots/phone-home.jpg" width="32%" alt="Home page on a phone" />
  <img src="docs/screenshots/phone-map.jpg" width="32%" alt="Search map on a phone" />
  <img src="docs/screenshots/phone-listing.jpg" width="32%" alt="Listing page on a phone" />
</p>

## Built with

| Part | Tools |
|---|---|
| Web app | React 18, Vite 8, React Router 7, Leaflet with OpenStreetMap |
| API | Node.js, Express, zod |
| Sign-in and data | Firebase Auth, Firestore |
| Photos | Cloudinary |
| Android app | Capacitor |
| Hosting | Netlify, with the API as a Netlify Function |
| Checks | Node's test runner, ESLint, CodeQL, Gitleaks, Dependabot |

## Architecture

```mermaid
flowchart TB
  app["<b>Web and Android app</b><br/>React, one codebase"]

  subgraph api["API: Express in a Netlify Function"]
    direction TB
    guard["Security headers, CORS, rate limits"]
    check["Token check, zod validation"]
    routes["Routes"]
    store["store.js: hides exact locations"]
    guard --> check --> routes --> store
  end

  auth["Firebase Auth"]
  photos["Cloudinary<br/>photos"]
  db[("Firestore<br/>direct access denied")]

  app -- "1. sign in" --> auth
  app -- "2. request with ID token" --> guard
  check -- "verify token" --> auth
  routes -- "checked photos" --> photos
  store --> db
```

Maps and place search come straight from OpenStreetMap.

**Why it's built this way**

- **The browser never touches the database.** Firestore's rules deny everything, so every read and write goes through the API, where permissions are checked in one place.
- **Exact locations stop at the data layer.** `store.js` is the only file that reads listings, and it rounds the pin for everyone except the owner. A new route can't forget to.
- **One codebase, three targets.** The same React build is the website, the Docker image and the Android app.
- **The API is a normal Express app.** A thin wrapper runs it as a Netlify Function, so it also runs on any server.
- **Polling, not websockets.** Functions can't hold connections open, so chat and alerts check every few seconds.

## Security

| Risk | What Roomie does |
|---|---|
| Finding someone's home | Public pins are rounded to a grid, at most 400 m from the real spot and always inside the 600 m circle. Distance search uses the rounded pin too, so it can't be used to narrow down the address. |
| Reading other people's data | Every private route verifies a Firebase ID token and checks ownership. Chats open only for the two people in them, and hidden listings only for their owner and admins. |
| Becoming an admin | Profile updates accept a fixed list of fields, and `role` isn't one of them. |
| Harmful uploads | Files are checked by their contents, not their name, and limited to 8 at 5 MB. Photo links must point to known image hosts. |
| Script injection | A content security policy on every page, and React's escaping. Lint blocks raw HTML. |
| Flooding and scraping | Limits per visitor, using the address Netlify saw rather than one the caller can fake. At most 100 listings per request. |
| Leaked keys | Secrets live only in environment variables. Gitleaks scans the full history. |

## CI/CD

```mermaid
flowchart TB
  push["Pull request or push to main"]
  push --> ci["CI<br/>lint, API tests, build"]
  push --> sec["Security<br/>CodeQL, Gitleaks, npm audit"]
  push -- "client/ changed" --> apk["Android<br/>debug APK to download"]
  push --> netlify["Netlify"]
  netlify -- "pull request" --> preview["Preview site"]
  netlify -- "main" --> live["Live site"]
  live --> smoke["Live site check"]
```

- **The live site check** waits until Netlify is serving that exact commit. It then confirms that listings load without exact locations, private routes refuse strangers and the security headers are set.
- **Security scans** also run every Monday, to catch problems published since the last change.
- **Dependabot** opens a pull request each week for outdated packages. Workflow actions are pinned to exact versions.

Netlify deploys on its own, so a failed check doesn't stop a deploy. Merge only when the checks are green.

Run the same lint, tests and build locally:

```bash
npm run ci
```

## Run it on your computer

You need Node 24, a [Firebase](https://console.firebase.google.com) project and a free [Cloudinary](https://cloudinary.com) account.

**1. Set up Firebase**

- Under *Authentication → Sign-in method*, turn on Email/Password and Google.
- Create a Firestore database in production mode. `asia-south1` (Mumbai) is closest to the users.
- Under *Project settings → Your apps*, add a web app and note its config.
- Under *Project settings → Service accounts*, generate a private key. Never commit this file.

**2. Install and configure**

```bash
git clone https://github.com/shiiiviiiiiiii/roomie.git
cd roomie
npm run install:all
cp .env.example .env
```

Fill in `.env`:

| Variable | Where it comes from |
|---|---|
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | The service account file. Keep the `\n` sequences in the key. |
| `VITE_FIREBASE_*` | The web app config |
| `CLOUDINARY_URL` | Cloudinary dashboard, under API Keys |
| `CORS_ORIGINS` | The addresses allowed to call the API. The default works locally. |

**3. Lock the database, then start**

Roomie reads and writes only through its API, so the included rules block direct access.

```bash
npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID
npm run seed          # optional: 35 made-up listings and two demo accounts
npm run dev           # API on http://localhost:4000
npm run dev:client    # in a second terminal: the site on http://localhost:5173
```

> [!WARNING]
> `npm run seed` creates `admin@roomie.demo` and `demo@roomie.demo`, whose passwords are public in [`server/src/seed.js`](server/src/seed.js). Don't seed a live project, or delete those accounts straight afterwards.

To make your own account an admin, set `role` to `admin` on its document in the Firestore `users` collection.

<details>
<summary><b>Run it without a Firebase project</b></summary>

The Firebase emulators need a recent Java (`firebase-tools` tells you which version). Photo uploads still need Cloudinary.

```bash
npx firebase-tools emulators:start --only auth,firestore --project demo-roomie
```

Add this to `.env`, and leave `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` empty:

```bash
FIREBASE_PROJECT_ID=demo-roomie
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
VITE_USE_FIREBASE_EMULATORS=true
VITE_FIREBASE_API_KEY=demo-key
VITE_FIREBASE_AUTH_DOMAIN=demo-roomie.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=demo-roomie
VITE_FIREBASE_APP_ID=1:1:web:a
```

Then run the seed and the two dev commands from step 3.

</details>

## Deploy

**Netlify.** Connect the repository. [`netlify.toml`](netlify.toml) already has the build and routing settings. Add the variables from your `.env` under *Environment variables*, and set `CORS_ORIGINS` to your site's address. Then add your domain in Firebase under *Authentication → Settings → Authorized domains*, or Google sign-in will be refused.

**Docker.** With `.env` filled in, this serves the site and the API together on port 4000:

```bash
docker compose up --build -d
```

**Android.** The [Build Android APK](.github/workflows/build-apk.yml) workflow builds a debug APK whenever `client/` changes. Download it from the workflow run, under *Artifacts*. It talks to the live API, so `CORS_ORIGINS` on Netlify must include `https://localhost`, the address the app runs from.

## Where things are

```
client/src/
  pages/         one file per screen
  components/    shared pieces: cards, maps, chat, floor plans, layout
  context/       signed-in user, pop-up messages
  lib/           API calls, Firebase, formatting, small hooks
  styles/        tokens.css holds the colours and type; the rest build on it
client/android/  Android project (Capacitor)
server/src/
  index.js       security headers, rate limits, routes
  routes/        one file per resource
  store.js       every Firestore read and write
  seed.js        demo data
  utils/         location rounding, photo link checks, visitor address
server/test/     API tests, run against an in-memory database
.github/         CI, security scans, live site check, Android build
netlify/         runs the API as a serverless function
```

## API

Signed-in requests send a Firebase ID token as `Authorization: Bearer <token>`.

| Endpoint | Who | Purpose |
|---|---|---|
| `GET /api/listings` | Anyone | Search, including `near_lat`, `near_lng`, `near_km` |
| `GET /api/listings/:id` | Anyone | One listing |
| `POST /api/listings` | Signed in | Post a room |
| `PUT`, `DELETE /api/listings/:id` | Owner or admin | Edit or delete |
| `POST /api/listings/:id/save` | Signed in | Save or unsave |
| `POST /api/listings/:id/report` | Signed in | Report a listing |
| `GET /api/users/:id` | Anyone | Public profile |
| `GET`, `PATCH /api/auth/me` | Signed in | Your profile and alert area |
| `/api/conversations` | Signed in | Chats and messages |
| `/api/visits` | Signed in | Request, confirm, decline or cancel a visit |
| `/api/notifications` | Signed in | Alerts |
| `POST /api/upload` | Signed in | Photos, up to 8 at 5 MB each |
| `/api/admin` | Admin | Reports, hiding listings, totals |

Each visitor gets 1,500 reads and 150 writes per 15 minutes, with a lower limit on profile changes.

## Good to know

- Search filters in memory after one Firestore query. That suits a few thousand listings; beyond that, move the filters into indexed queries.
- Phone sign-in, email, SMS and push are placeholders. Alerts appear inside the app only.
- The Terms, Privacy and Cookies pages are templates with **[TODO]** gaps. Fill them in and have a lawyer check them before relying on them.

Demo photos are from [Unsplash](https://unsplash.com). Maps and place search use [OpenStreetMap](https://www.openstreetmap.org/copyright) data.
