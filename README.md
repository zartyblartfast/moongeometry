# MoonGeometry

MoonGeometry is an interactive educational web app for seeing how the Moon's orbital geometry becomes the Moon's apparent path in a local sky.

Live site:

```text
https://moongeometry.com
```

The current working app lives in [`app/`](app/). It is a React / Vite / Three.js prototype imported from the Grok-generated `moon-path-source.zip` and then iterated in this repository.

---

## Current app

Run the app from the `app/` directory:

```sh
cd app
npm ci
npm run dev
```

The app is committed with `app/.grok/app-env.json` containing:

```json
{
  "VITE_AUTH_ENABLED": "false"
}
```

That flag disables the imported Grok auth gate for local/public development. If you regenerate the Grok scaffold or delete `.grok/`, restore that file or set `VITE_AUTH_ENABLED=false` in your environment.

The local development server runs at:

```text
http://localhost:8080/
```

The current screen contains two main synchronized views:

1. **Orbital geometry**
   - A Three.js/WebGL schematic of Earth, the equator, the ecliptic, sunlight direction and the Moon's inclined orbit.
   - The globe uses generated Natural Earth coastline data and includes an observer marker plus day/night/twilight shading.
   - Distances and sizes are intentionally schematic.

2. **Local sky path**
   - A 2D backyard-sky chart showing the resulting apparent Moon path for the selected latitude, longitude, date and mean solar time.
   - It displays ephemeris-backed apparent Moon altitude/azimuth, declination, phase, illumination and apparent-centre rise/set, plus the underlying geometric altitude relationship.

The controls include:

- latitude and longitude sliders
- date
- **mean solar time** at the selected longitude
- a read-only UTC reference for the same instant
- read-only local civil time derived from the selected coordinates, including date-specific daylight-saving rules
- explicit place lookup via OpenStreetMap/Nominatim search
- an Edge-on camera-roll control that levels either the equator or ecliptic without changing their fixed 23.4° separation

The time input is deliberately **not** civil/watch time. The URL stores mean-solar `date` and `time`, plus `lat` and `lon`:

```text
?lat=51.5&lon=-0.1&date=2026-12-21&time=21:00
```

Place search sets coordinates rather than an editable time zone. The app maps those coordinates approximately to an IANA time-zone identifier, then uses the browser's date-specific time-zone rules to display civil time. Near time-zone borders, verify the resulting zone before using it for legal, travel, scheduling or operational purposes.

The last selected place label and its exact coordinates are remembered in browser storage and restored on a later visit. An unrelated location supplied in a shared URL takes precedence over that remembered place.

The app also includes an **Explain** panel with:

- a summary of how the left geometry becomes the right sky path
- live calculation values from the model
- a scientific-basis section with Kepler/Newton/Cassini context and modern reference sources
- model limits

---

## Current model

The app separates ephemeris-backed observed values from an intentionally schematic teaching diagram.

The user-facing Sun and Moon altitude, azimuth and declination; lunar phase, illumination and ecliptic coordinates; sky dots and arcs; and apparent-centre rise/set are produced locally through the pinned `astronomy-engine` ephemeris provider. Local-sky positions are topocentric and include observer parallax. No runtime network ephemeris call is made.

The provider retains geometric altitude for the spherical-astronomy explanation and airless comparisons. The local-sky display then applies Astronomy Engine's standard sea-level atmospheric-refraction model. Daily events follow the moving Sun and Moon over the selected mean-solar date, independently of the frozen illustration and Slide the Moon. Moonrise/set use apparent centre altitude 0° (no lunar radius); sunrise/sunset use the conventional upper limb, geometric centre altitude −50′. Neither includes terrain, elevation or actual weather. A set can precede a rise or occur alone. The event clocks show the containing minute, mean solar then UTC. Shared URLs preserve coordinates and the selected solar minute.

The editable date/time remains **mean solar time** at the selected longitude. UTC and local civil time are read-only references for the same instant, not additional editable clocks. Civil time is derived from an approximate coordinate-to-zone lookup and the browser's time-zone data.

The Three.js orrery remains educational and schematic. Geocentric ephemeris directions drive the displayed Sun and Moon angles. The coastline map is generated from Natural Earth data and geographically aligned, but it is only an orientation map rather than a terrain model. Object sizes, distances, orbit-hoop radius, sunlight-ray length and overall scale are not realistic. The app does not render libration, detailed lunar surface orientation or a Cassini-state model.

The earlier simple/mean-orbit provider remains in the codebase for comparison and testing, but it is not the active observed display model.

MoonGeometry is not a precision navigation or almanac tool. For work where conventions and precision matter, compare against a published almanac or specialist service.

The label in the app is intentional:

> Angles true · distances fiction

The label describes the visual teaching model: its directions are ephemeris-driven, while its scale and drawn geometry are simplified.

---

## Repository layout

```text
app/                         Current runnable React/Vite/Three.js app
sketches/                    Earlier disposable UI layout sketches
*.md                         Product, astronomy and UI design notes
Moon_Path_Vision_Specification.docx  Imported vision/spec document
```

The `app/` tree still contains some imported Grok scaffold code for auth, app-data and preview hosting. The MoonGeometry product code is concentrated in `app/src/components/moon-app.tsx`, `space-scene.tsx`, `sky-chart.tsx`, `moon-phase.tsx`, `app/src/lib/astro.ts`, and `app/src/lib/astronomy/`.

Ignored local/generated items include:

```text
app/node_modules/
app/.vercel/
tools/
*.zip
```

---

## Documentation status

The root specification documents were written before and during the prototype process. They describe the intended broader product direction, not the exact current screen.

In particular:

- `PRODUCT_SPEC.md`, `TECHNICAL_SPEC.md`, `ASTRONOMY_MODEL.md`, `UI_UX_SPEC.md`, `DESIGN_SYSTEM.md`, `DEVELOPMENT_ROADMAP.md`, `DIAGRAM_STRATEGY.md` and `REQUIRED_DIAGRAMS.md` are **planning / next-design documents**.
- Some of those documents discuss a future “Moon Visibility Explorer” with SVG-first diagrams, a separate local-horizon view, timelines and validated ephemerides.
- The current app in `app/` is a different prototype direction: a compact two-view React/Three.js app with an orrery-style view and local sky-path chart.
- `sketches/` contains previous UI explorations and should not be treated as the current app layout.

When in doubt, treat `app/` as the program and the root specs as design background / future roadmap.

---

## Useful commands

From `app/`:

```sh
npm run dev        # local server
npm run typecheck  # TypeScript check
npm test           # all discovered tooling and application tests
npm run test:refraction # rendered refraction, orientation and real PNG regression
npm run build      # production build
```

`npm test` discovers `*.test.mjs` and `*.test.ts` files recursively under
`app/scripts/` and `app/src/`, runs each file once, and propagates test failures.
Discovery does not rely on shell glob expansion, and an empty suite is an error.
New tests using these filenames are included automatically. The refraction
browser regression is included in `npm test` and can also be run alone with
`npm run test:refraction`. It starts and closes its own loopback server on an
available port; it does not use or stop an existing dev server. Install its
Chromium runtime once with `npx playwright install chromium` after installing
npm dependencies. A missing browser is a test failure, not a silent skip.
Other browser checks such as `npm run test:sliders -- <base-url>` remain separate
and require a running app.

---

## Scientific context

The active observed model uses an ephemeris provider, while the presentation remains an educational simplification grounded in standard ideas:

- topocentric equatorial-of-date positions and observer parallax
- spherical astronomy for converting equatorial coordinates to geometric local altitude/azimuth
- standard-atmosphere refraction for displayed apparent altitude and centre rise/set
- lunar orbital inclination relative to the ecliptic
- ephemeris-backed lunar phase and illumination
- historical context from Kepler, Newton and Cassini
- modern reference standards such as the Astronomical Almanac, USNO services and JPL Horizons for precision comparison

The scientific-basis section in the app distinguishes the active calculations, historical/physical context and intentionally schematic visual geometry.
