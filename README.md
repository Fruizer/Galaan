# Galaan

**Make time for your people.**

Galaan helps barkadas turn “G, maybe” into an actual gala. Plan together, sign your RSVP, track the ambagan, and check how to get there—all in one place.

Built for desktop and mobile, with Supabase-backed accounts and shared circle data. **Commute is in beta:** route coverage is selective, and some boarding points, walking approaches and fares still need confirmation.

## Features

### Plan with your circle

- Sign up or sign in with email and password, then choose a display name and profile picture.
- Create multiple circles or join through a private invite link or circle code.
- Browse a monthly calendar, this month’s upcoming plans, later galas and a separate past-gala archive.
- Let any circle member create a gala; the creator can edit or delete their plan.
- Set a vibe, date, meet-up time, start time, venue, minimum headcount and notes.
- RSVP **Going**, **Maybe** or **Can’t go**. Going includes a finger- or mouse-drawn **pirma**.
- Watch a plan move from **Drawing** to **May Kulay Na** when enough people commit.
- Track shared expenses and paid/unpaid contributions; add recap notes and album links after a gala.
- Open venue links, export a calendar event, and hand a gala’s destination to Commute.
- Sync shared circle changes through Supabase Realtime.
- Use light or dark mode, update your profile, and replay the guided tour.

### Find your way · Commute beta

- Search Philippine addresses and landmarks, use your location with permission, or place and adjust map pins.
- Swap your starting point and destination, compare available transit options, or get a walking-only route.
- Choose from 33 public place references around FEU, Cubao, Welcome Rotonda, Marikina, Fairview, Novaliches, Holy Cross/Odelco, Masinag, Binondo, Intramuros, the National Museums, Makati and BGC.
- Explore supported LRT-1, LRT-2 and MRT-3 connections, plus selected jeep, modern-jeep, UV, bus and reported Panorama–SM Masinag e-trike services.
- See **solid green** mapped ride sections, **long green dashes** for approximate ride corridors, and **short terracotta dashes** for available walking connections.
- Read ride instructions, reported signboards, walking estimates and fare information where supported by evidence.
- Open Commute without signing in. Your starting location is not shared with a circle.

Commute is a small, evidence-backed route network, **not complete Metro Manila navigation**. Coverage is strongest around Cubao, Marikina and Morayta/FEU, with selected connections to common gala areas. It has no live departures, traffic, service availability or guaranteed total journey time. “Modern jeep” does not necessarily mean electric.

Selected northern connections cover the SM Fairview / Fairview Terraces area, Novaliches Bayan, SM Novaliches, Holy Cross/Odelco, Quirino–Mindanao, SM North and QCity Route 4. Holy Cross–North EDSA offers UV, bus and a two-jeep transfer option. Odelco trips include a separate approach to public-road loading areas. Inner Lagro streets need a separate local connection. The Panorama / Bon River feeder is reported service; its exact gate-side curb, road trace and current fare remain unconfirmed. See [northern coverage notes](COMMUTE-NORTH-QC.md).

Welcome Rotonda adds selected SM North, Cubao, FEU/Morayta and Fairview connections, plus QCity Route 3 to Aurora–Katipunan. Loading approaches differ between E. Rodriguez, Quezon Avenue and España. Reported jeep corridors remain approximate; unknown road shapes and stop-pair fares are not invented.

Walking paths are estimates from mapped pedestrian routes. Station and loading-area references do not certify an open gate, correct platform, legal loading curb, safe crossing or step-free access. Unknown ride sections and walking connections remain explicitly incomplete. A walking-only result does not mean there is no public transport.

See [Commute setup and coverage](COMMUTE-BETA.md) and [FEU route verification notes](COMMUTE-FEU-VERIFICATION.md) for the current evidence and limits.

## Run locally

**Requirements:** Node.js 22.18+ or a newer LTS release, npm, a Supabase project, and a Geoapify API key for Commute.

```bash
git clone https://github.com/Fruizer/Galaan.git
cd Galaan
npm ci
```

Copy `.env.example` to `.env.local` and fill in your project’s values:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
VITE_GEOAPIFY_API_KEY=your-geoapify-key
```

Use the Supabase **publishable** key in the frontend, never a service-role or secret key. `VITE_*` variables are included in the browser build; the Geoapify key should be restricted to the intended website origins/referrers. Keep real values in the ignored `.env.local`, not in source control.

### Supabase setup

1. Apply the SQL files in [`supabase/migrations`](supabase/migrations) in filename order. For an existing project, apply only migrations that are still pending. These configure the schema, access policies, profile/avatar storage, onboarding, circle codes, shared updates and event time zones.
2. Enable email/password authentication. The current sign-up flow expects an immediate session with **Confirm email disabled**; this means email ownership is not verified. Supporting confirmation emails requires adapting that flow.
3. Configure the site URL and allowed redirect URLs for your local and hosted app in Supabase Authentication.
4. Confirm the migrations’ Realtime publication changes are present so shared updates reach other members.

The calendar and circle features require Supabase configuration. Commute can be explored independently with a Geoapify key.

Start the app:

```bash
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173/`. Open the **Commute** tab or visit `/#commute`. Restart Vite after changing environment variables.

For isolated Commute testing:

```bash
npm run dev:commute
```

Open `http://127.0.0.1:5174/commute-beta.html`. The “Private beta” label describes its development stage; it is not an access-control mechanism.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the main app locally |
| `npm run dev:commute` | Start the isolated beta server on port 5174 |
| `npm run test:commute` | Run commute matching, geometry, walking and integration regression tests |
| `npm run lint` | Check source with Oxlint |
| `npm run build` | Type-check and build the main app, including lazy-loaded Commute, into `dist/` |
| `npm run build:commute` | Type-check and build the standalone Commute entry into `dist-commute-beta/` |
| `npm run preview` | Preview a production build locally |

## Deploy with Cloudflare Pages

The main app is a static Vite build. Use these Pages settings:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Repository root |

Set all three environment variables from `.env.example` in Cloudflare for each environment you use. They must be present **when the build runs**; save the values and rebuild/redeploy after changing them. Keep the existing Supabase values when adding Geoapify.

The normal build includes Calendar and Commute; use `npm run build:commute` only when deliberately deploying the separate standalone beta. It is not the main app build.

A push to the configured production branch can automatically update the live site. Use another branch and a preview deployment when you want to test without replacing production. See Cloudflare’s [build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/) and [Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/) documentation.

## Data and privacy

- Accounts, profiles, circles, galas, RSVPs, signatures, expenses and recaps use Supabase with database access policies. Avatar files use private Supabase Storage.
- Commute searches and requested walking coordinates go to Geoapify. Map views request OpenFreeMap tiles based on OpenStreetMap data.
- Commute does not save or share origin/destination searches with circles. Its search and walking caches stay in memory; beta feedback stays on the current device until manually exported.
- Walking requests use the existing Geoapify allowance, including separate access and transfer segments for the selected transit option.
- Map attribution must remain visible. OpenStreetMap data is © OpenStreetMap contributors under [ODbL](https://www.openstreetmap.org/copyright); other route evidence is linked in the Commute documentation.

## Project structure

```text
src/
  components/       Calendar, circles, forms, profiles and shared UI
  commute/          Map, place search, supported route data and journey matching
  lib/              Supabase client and shared data operations
  utils/            Calendar and event-export helpers
supabase/migrations/ Database and storage setup
public/              Brand assets and static files
tests/               Commute regression checks
```

Built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide, Supabase and MapLibre GL. Commute uses Geoapify for place search and walking routes, and OpenFreeMap for street tiles.
