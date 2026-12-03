# Project Structure

Vite + React + TypeScript + Tailwind v4 + shadcn/ui. Design direction: "Transit Line"
(each day is a metro line, stops are stations). Data lives in Firebase Realtime
Database under `/itineraries/{id}` = `{ meta, days, packing, budget, food, notes, bookings }`.

```
itinerary/
├── index.html                 # Landing page entry  → src/pages/landing/main.tsx
├── app/index.html             # Trip page entry      → src/pages/trip/main.tsx  (/app/?id=<trip>)
├── vite.config.ts             # Multi-page build, base "./", vendor chunks (firebase, react)
├── components.json            # shadcn/ui config
├── .github/workflows/deploy.yml  # Build + deploy dist/ to GitHub Pages on push to master
└── src/
    ├── styles/globals.css     # Design tokens (light/dark), 8 day-line colours, print rules
    ├── lib/
    │   ├── types.ts           # Trip data types (matches the database schema)
    │   ├── firebase.ts        # Config storage (localStorage "fb_config"), connect(), clean()
    │   ├── format.ts          # Dates, countdown, trip phase, ₱ formatting
    │   ├── maps.ts            # Google Maps links, geocoding (Photon → Nominatim)
    │   ├── lines.ts           # Day colour ↔ line token mapping
    │   ├── seed*.ts           # Kaohsiung sample + defaults for new trips
    │   └── theme.ts           # Light / dark / system (localStorage "theme")
    ├── hooks/
    │   ├── use-trip.ts        # One trip: live sync, optimistic update, undo, offline, demo mode
    │   ├── use-trips.ts       # Trip list for the landing page
    │   └── use-theme.ts, use-media-query.ts
    ├── components/
    │   ├── ui/                # shadcn/ui components
    │   └── form-sheet, field, confirm, empty-state, error-boundary, theme-menu, providers
    └── pages/
        ├── landing/           # Trip list, create, delete, connect Firebase
        └── trip/
            ├── trip-app.tsx   # Loading / setup / not-found / error states, tabs in URL hash
            ├── shell.tsx      # Top bar, header, desktop tabs, mobile bottom bar
            ├── meta-form.tsx, setup-screen.tsx
            └── tabs/          # itinerary, packing, budget, food (+ food-map), notes, bookings
```

## Commands

| | |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the built site |

## Deploying

Pushing to `master` runs the GitHub Actions workflow. In the repo's
Settings → Pages, Source must be **GitHub Actions**.

## Adding a trip

Use "New itinerary" on the landing page; no code changes are needed.
