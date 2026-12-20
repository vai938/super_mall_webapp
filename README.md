# Vista Square

Shop directory, offer management and floor guide for a five-level shopping mall. Visitors look up shops by level and unit number, browse current offers, compare products side by side and find their way with a floor guide. The mall office manages shops, offers, levels and categories from an admin console.

Built during my Unified Mentor internship as the "Super Mall Web Application: manage shop offers, products and location" project.

**Live:** https://super-mall-webapp.vercel.app

## Features

### For visitors

- **Interactive mall model.** The home page opens on a 3D model of the five levels (three.js). Point at or tap a level to raise it: the levels above turn translucent so its shops show, and selecting it opens that level in the floor guide. Coloured blocks are shops in the directory; hover one for its name, select it to open the shop. Typing a unit number in the search marks that unit in the model as you type.
- **Directory** grouped by level, searchable by shop name, owner, product or unit number. Filter by level and category, sort by level (up or down) or name, and switch between list and card layouts.
- **Quick unit search.** Enter a unit number, a level, or both. A unit opens that shop; a level opens it in the floor guide. Mismatches get a specific answer ("Unit 305 is on level 3, not level 2").
- **Offers** from every shop, set as an editorial list with the leading offer featured, each with a status worked out from its dates (current, starting soon, ended), discount, regular price and availability. Filter by level and status, sort by discount, price or end date.
- **Product comparison.** Pick up to four offers and compare offer price, regular price, saving, dates, availability, what's included and location in one table. The lowest price and biggest discount are marked. The selection is kept between visits.
- **Floor guide.** An architectural plan of each level: units either side of the concourse and atrium, shopfronts in the level's colour, offers marked per unit. A small model of the building beside it shows which level you're on; units sit in the same positions as in the 3D model.
- **Shop details** in an accessible dialog: owner, contact links, all offers, and a "Show on floor guide" shortcut.

### For the mall office (admin console)

- Overview of shops, current, upcoming and ended offers, a level-by-level breakdown, offers ending this week and shops without offers.
- Add, edit and delete shops, with validation (unit numbers follow the level, so level 3 units are 300 to 399, and must be unique).
- Manage each shop's offers: prices, automatic discount label, start and end dates, availability.
- Level, category and shop-owner reports, each exportable to CSV.

### Product quality

- Loading skeletons, empty states and error states with a retry on every screen. If Firestore can't be reached, the last copy seen in the browser is shown with a notice.
- Responsive from 390px phones up; keyboard accessible, with visible focus, a skip link, labelled controls and native modal dialogs.
- Reduced-motion preferences respected: the model appears in place and levels move without animation. Fonts are self-hosted and the admin console loads on demand.
- The 3D model is code-split: three.js (about 140 kB gzipped) loads after the page, behind an SVG drawing of the same model that appears straight away. Without WebGL, or if the WebGL context is lost, the SVG version stays and keeps the same interactions. Add `?model=static` to the URL to see it. Frames are only rendered while something moves, and phones get a lighter scene without shadows.

## Architecture

```
src/
  App.jsx                 routes; admin screens are lazy-loaded
  pages/home/             public directory: hero, directory, offers, compare, floor guide
  pages/home/model/       mall model: shared geometry and hit testing (mallModel.js),
                          SVG drawing (StackDiagram), three.js scene (MallScene, lazy-loaded)
  pages/admin/            admin console screens and route guard
  components/ui/          shared UI: dialog, toasts and confirmations, states, signage elements
  components/layout/      header, footer
  services/
    mallStore.js          shop data API; picks a data adapter in one place
    data/localAdapter.js  sample data in browser storage (no Firebase import)
    data/firestoreAdapter.js  Firestore, loaded only when configured
    auth.jsx              Firebase Authentication + demo session
  lib/                    Firebase setup, validation (Zod), formatting, CSV export
  data/                   mall levels and categories, fictional sample shops
firestore.rules           security rules (public read, admin-only writes)
```

- **Stack:** React 18, Vite 5, React Router 6, Tailwind CSS 3, three.js, Firebase 10 (Firestore and Authentication), Zod.
- **Design:** limestone and ivory grounds, navy ink and brass details, with one wayfinding colour per level. Headlines and prices are set in Bodoni Moda, the interface in Manrope, both self-hosted.
- **Model geometry:** one module lays out the plates and units and defines the camera projection. The WebGL scene, the SVG drawing and the floor plan all read from it, and pointer hit testing is done on the projected shapes, so the 3D and fallback versions behave the same.
- **Data model:** one Firestore document per shop in the `shops` collection, with its offers embedded as an array (`shopOffer`). Field names are kept from the original version so existing data keeps working.
- **Data modes:**
  - *Live:* Firebase is configured, so data comes from Firestore.
  - *Demo:* no Firebase config, so the app runs on fictional sample data stored in the browser and says so in a banner.
  - *Demo admin session:* anyone can explore the admin console on a private copy of the sample data. It runs on the local adapter, which has no Firebase dependency, so it cannot write to Firestore.

## Security

- Admins sign in with **Firebase Authentication** (email and password). An account is an administrator only if a document exists at `admins/{uid}`. Those documents are created by the project owner in the Firebase console; clients can't create, list or change them.
- `firestore.rules` allows public reads of shops and admin-only writes, validates field types and sizes, and blocks all client access to everything else, including the legacy `admin` collection.
- The browser route guard only decides what to show. Firestore rules are what actually protect the data.
- Admin form input is validated with Zod before saving. User-provided text is rendered as text (no raw HTML), Instagram links are only built from valid handles, and CSV exports neutralise spreadsheet formulas.
- No credentials or keys are hardcoded. Firebase web config comes from environment variables.
- `vercel.json` adds a Content-Security-Policy and other security headers, plus SPA rewrites so deep links such as `/admin` work.

## Getting started

Requirements: Node.js 18+ and npm (or Bun).

```bash
npm install
npm run dev        # http://localhost:3000
```

Without a `.env.local` file the app starts in demo mode with sample data.

Other scripts:

```bash
npm run build      # production build in dist/
npm run preview    # serve the build locally
npm run lint
```

## Connecting Firebase

1. Create a Firebase project and add a **Web app** (Project settings > Your apps).
2. Copy `.env.example` to `.env.local` and fill in the values from the web app config:

   ```
   VITE_FIREBASE_API_KEY=
   VITE_FIREBASE_AUTH_DOMAIN=
   VITE_FIREBASE_PROJECT_ID=
   VITE_FIREBASE_STORAGE_BUCKET=
   VITE_FIREBASE_MESSAGING_SENDER_ID=
   VITE_FIREBASE_APP_ID=
   ```

   On Vercel, add the same variables under Project settings > Environment Variables. The Firebase web config isn't secret, but keeping it in the environment means each deployment can point at its own project.
3. Create a **Cloud Firestore** database.
4. Deploy the security rules (requires the [Firebase CLI](https://firebase.google.com/docs/cli) and access to the project):

   ```bash
   firebase login
   firebase use <your-project-id>
   firebase deploy --only firestore:rules
   ```

5. Enable **Authentication > Sign-in method > Email/Password**.
6. Create the admin user under **Authentication > Users > Add user**, then copy its **User UID**.
7. In **Firestore**, create a collection named `admins` with a document whose ID is that UID. A field such as `name: "Mall office"` is optional; it's shown in the console.
8. If you used an earlier version of this project, delete the old `admin` collection from Firestore. It stored passwords in plain text and is no longer used.

The shop list starts empty in a new project. Add shops from the admin console.

## Screenshots

Taken from the demo build with the fictional sample data.

![Home page with the interactive model of the five levels](docs/screenshots/home.jpg)

| A level raised | Unit search marking unit 302 |
| --- | --- |
| ![Level 3 raised, levels above translucent](docs/screenshots/model-level.jpg) | ![Unit 302 marked in the model](docs/screenshots/model-search.jpg) |

| Directory | Offers |
| --- | --- |
| ![Directory](docs/screenshots/directory.jpg) | ![Offers](docs/screenshots/offers.jpg) |

| Product comparison | Floor guide |
| --- | --- |
| ![Comparison](docs/screenshots/compare.jpg) | ![Floor guide](docs/screenshots/floor-guide.jpg) |

| Admin overview | Without WebGL (SVG model) |
| --- | --- |
| ![Admin overview](docs/screenshots/admin-overview.jpg) | ![SVG version of the model](docs/screenshots/model-static.jpg) |

<img src="docs/screenshots/mobile.jpg" alt="Home page at 390px" width="300">

## Project documents

- [Project report (PDF)](docs/project-report.pdf)
- [Demo video](docs/demo.webm)
- [User flow diagram](docs/design/user-flow-diagram.png)
- [Admin system design](docs/design/admin-system-design.png)
- Original logo explorations: [docs/brand](docs/brand)

All shop names, people, phone numbers and offers in the sample data are fictional.
