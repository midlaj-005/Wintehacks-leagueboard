# Amazon Winter Hacks — OSL Tournament Hub

An independent, standalone web application created for **Amazon Winter Hacks**, redesigned with a frost-glass winter aesthetic while preserving full tournament management, real-time Cloud Firestore synchronization, and Firebase Admin authentication.

> **Isolation Guarantee:** This project lives in its own independent `Amazon-Winter-Hacks` directory with separate configuration, build scripts, and hosting setup. The original `OSLManager4` repository and live deployment are completely untouched.

---

## Visual Theme & Design System

- **Deep Navy (`#131921`) & Amazon Dark Blue (`#232F3E`)**: Sticky frosted navigation bar, winter hero showcase, and high-contrast scorecards.
- **Amazon Orange (`#FF9900`)**: Primary CTAs, active navigation tabs, rank highlights, live match indicators, and curved winter horizon accents.
- **Ice Blue (`#DDF4FF`), Snow White (`#FFFFFF`), & Light Background (`#F4F8FC`)**: Crisp frost-tinted surfaces, glassmorphic KPI pods, and clean editorial readability, paired with an instant **Frost Light / Arctic Night** theme toggle.
- **Subtle Animated Snowfall**: Non-intrusive `<canvas>` snowfall engine (`src/snowfall.js`) that honors `prefers-reduced-motion` and includes a header toggle.
- **Premium Typography & Transitions**: `Plus Jakarta Sans`, `Inter`, and `JetBrains Mono` with smooth tab transitions and responsive desktop/mobile navigation.

---

## Preserved & Enhanced Features

- **Home & Winter Hero**: Live counters (Clubs, Players, Played, Upcoming), featured match spotlight, latest result card, tournament honor roll, and quick command deck.
- **Fixtures & Results**: Filter by `All`, `UPCOMING`, `LIVE`, or `COMPLETED`, inspect detailed player contributions in the Match Center modal, and (when authenticated as Admin) schedule/edit/delete fixtures or log match scores.
- **Live League Standings**: Auto-calculated table (`PTS`, `GD`, `GF`, `W/D/L`) plus Golden Boot (Top Scorers) and Playmaker (Top Assists) leaderboards.
- **Players & Squads**: Instant search by player name or jersey `#`, club dropdown filter, position filter chips (`GK`, `CB`, `CM`, `ST`), fit/out badges, and Admin player CRUD.
- **Transfer Market**: Track transfers and quick swaps with Admin completion and deletion controls.
- **Firebase Cloud Firestore & Admin Auth**: Real-time `onSnapshot` listeners, Admin email/password login, custom claim + `admins/{uid}` verification, and automatic offline seed preview fallback if Firestore is unreachable.

---

## Quick Start

### 1. Run the Development Server

Using Node.js (v18+):

```bash
npm run dev
```

Or using PowerShell on Windows:

```powershell
.\serve.ps1
```

Then open `http://localhost:5173/`.

### 2. Run Unit Tests

```bash
npm test
```

### 3. Build for Production

```bash
npm run build
npm run preview
```

This creates a clean standalone `dist/` bundle ready for static hosting.

---

## Independent Deployment Setup

`firebase.json` is configured to deploy from `dist/`, and `.firebaserc` is intentionally excluded so the original live site cannot be overwritten by accident.

To deploy to your own separate Firebase project:

1. Copy `.firebaserc.example` to `.firebaserc`.
2. Replace `your-amazon-winter-hacks-project-id` with your new Firebase project ID.
3. Run `npm run build` followed by `firebase deploy --only hosting`.

---

## Project Structure

```text
Amazon-Winter-Hacks/
├── assets/teams/          # Club crest images
├── scripts/
│   ├── build.mjs          # Standalone dist/ bundler
│   └── dev-server.mjs     # Zero-dependency local dev & preview server
├── src/
│   ├── app.js             # UI views, modals, theme/snow controls, event bindings
│   ├── firebase.js        # Firebase App, Auth, Firestore sync & CRUD operations
│   ├── icons.js           # Winter-themed SVG icons & hero mountain illustration
│   ├── seed-fallback.js   # Preview/offline dataset
│   ├── snowfall.js        # Canvas snowfall particle controller
│   ├── standings.js       # Pure standings & tie-breaker engine
│   └── styles.css         # Amazon Winter Hacks design tokens & responsive CSS
├── tests/
│   └── standings.test.mjs # Unit tests for standings calculation
├── firebase.json          # Standalone hosting config targeting dist/
├── .firebaserc.example    # Template for an independent Firebase project
├── index.html
├── package.json
├── serve.ps1
└── site.webmanifest
```
