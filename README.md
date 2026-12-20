# Roomie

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
| Web app | React 18, Vite, React Router, Leaflet with OpenStreetMap |
| API | Node.js, Express, zod |
| Sign-in and data | Firebase Auth, Firestore |
| Photos | Cloudinary |
| Android app | Capacitor |
| Hosting | Netlify, with the API as a Netlify Function |

## Run it on your computer

You need Node 20 or newer, a [Firebase](https://console.firebase.google.com) project and a free [Cloudinary](https://cloudinary.com) account.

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

**Android.** The [Build Android APK](.github/workflows/build-apk.yml) workflow runs when `client/` changes on `main` and is meant to attach a debug APK. It doesn't pass yet: the Gradle step still fails.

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

- Chat and alerts check for news every few seconds rather than using websockets.
- Search filters in memory after one Firestore query. That suits a few thousand listings; beyond that, move the filters into indexed queries.
- Phone sign-in, email, SMS and push are placeholders. Alerts appear inside the app only.
- The Terms, Privacy and Cookies pages are templates with **[TODO]** gaps. Fill them in and have a lawyer check them before relying on them.

Demo photos are from [Unsplash](https://unsplash.com). Maps and place search use [OpenStreetMap](https://www.openstreetmap.org/copyright) data.
