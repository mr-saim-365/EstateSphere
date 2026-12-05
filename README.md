# EstateSphere Sales (Deliverable 1)

Agency website and agent back office for EstateSphere, built with React 19, Vite and Tailwind CSS v4.
All data is demo data and is stored in the browser (localStorage), so the whole demo runs with no backend.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

Needs Node 20 or newer. The maps use OpenStreetMap tiles, so they need an internet connection.

## What to try (milestone M2 demo story)

1. Home page: drag the living room in the hero, or press **Enter the full tour**.
2. Search: filter by price, bedrooms or **Has 3D tour**. Switch between grid, list and map.
3. Open **Skyline Residences** and press **Start Virtual Tour**. Walk between rooms with the white rings, use the floor plan, then **Book a viewing**.
4. Go to **Agent login**, choose **Imran Sheikh (manager)**. Your enquiry is at the top of the **Lead inbox** with the rooms you toured and an AI score.
5. Open the lead, approve the suggested reply, and drag the card across the **Pipeline**.
6. **Reset demo** (top banner) restores the starting data.

Direct tour link format: `/property/<slug>?tour=1&room=<roomId>`.

## Where things are

```
src/
  data/          listings, agents, content, seed leads, tours.json (room graph + hotspots)
  store/         zustand store: leads, viewings, favourites, tour tracking, notifications
  lib/           price formatting, search/filter, rule-based lead scoring (AI-S2)
  components/    TourViewer (360 viewer), FloorPlan, Concierge (AI-S1), Forms, MapView, ui kit
  pages/site/    public website pages
  pages/office/  back office: Today, Lead inbox, Pipeline, Lead profile, Viewings, Listings, Team performance
public/media/    rendered panoramas, room photos and building exteriors
tools/           Python renderer that generated the media (numpy + Pillow)
```

## Requirements covered in this build

| Area | IDs |
|---|---|
| Public site | SAL-01, 02, 03, 04, 05 (all 13 sections of 5.4), 06, 07, 08, 09, 10, 11, 12, 15, 17, 18, 19 |
| Start Virtual Tour | Opens over the page, branded loader, hotspots, floor plan, room strip, Ask / Book / Share / Save, end card, direct link, Request a virtual tour fallback, room-level tracking into the lead |
| Back office | SAL-20, 21, 23 (incl. CSV import, duplicate merge), 24, 25, 26 (speed-to-lead timer, tasks), 28, 30 |
| AI agents (demo logic) | AI-S1 concierge (English + Roman Urdu, hand-over), AI-S2 scorer with reason and override, AI-S3 follow-up drafts with approval, AI-S4 matchmaker |

Not yet built: guided New listing form with the AI listing writer (SAL-22 form, AI-S5), offers and deals (SAL-29), marketing and reports (SAL-31, 32), team settings (SAL-33), visitor accounts (SAL-16), blog article pages (SAL-14), Agent Copilot (AI-S7).

## Media

Every image and panorama is an original render made by `tools/scenes.py`, so there are no image-rights issues.
To swap in real photography, replace the files in `public/media/` (keep the names) or change the paths in `src/data/listings.js`.
Panoramas must be equirectangular (2:1). Room hotspots live in `src/data/tours.json`: `yaw` and `pitch` are in radians.
