# AVINYA 2027 — The Voyage Begins

Landing page for AVINYA 2027, the techno-cultural festival of IIIT Dharwad (12 — 14 March 2027).
A boat sails through three islands, one per festival day, then leaves the water for Hack2Future.

**Stack: Next.js (App Router) · React · TypeScript · Tailwind CSS. Nothing else.**
`package.json` has exactly `next`, `react` and `react-dom` as dependencies. Animation is CSS transitions and
keyframes plus one shared `requestAnimationFrame` loop; the ocean is a fragment shader on the browser's own WebGL API.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## How the voyage works

| Piece | File | Job |
| --- | --- | --- |
| Frame loop | `src/lib/engine.ts` | One shared `requestAnimationFrame`. Everything animated per frame subscribes here. |
| Shared state | `src/lib/world-store.ts` | A plain mutable object the timeline writes and the renderers read. Scrolling never causes a React render. |
| Timeline | `src/lib/voyage.ts` | Every transition as data (`seg(...)`), evaluated at time *t*. Pure, so nav jumps and reloads land correctly. Chapter timings are in `src/lib/chapters.ts` (`T`). |
| Pinned stage | `src/components/journey/Odyssey.tsx` | A tall track with one `position: sticky` stage. Scroll position → timeline time (eased) → world values + CSS variables. |
| Backdrop | `src/components/scenes/world/` | One full-screen shader: sunset ocean, the three art plates with reveal masks, water ripples, neon flicker, carnival lighting, spinning wheel, nebula, stars and planet. |
| Actors | `scenes/ocean/Boat.tsx`, `scenes/space/SpaceLayer.tsx` | The boat, station, astronaut and craft, as inline SVG positioned from the world values. |
| Particles | `scenes/ocean/AtmosphereCanvas.tsx` | Dust, neon motes, embers that become stars, and fireworks, drawn with Canvas 2D. |
| Text | `src/components/ui/SplitChars.tsx` + `globals.css` | Per-character reveals driven by CSS variables (`--in`, `--i`, `--n`). |

### Fallbacks

- `prefers-reduced-motion` or no WebGL: no pin and no canvas; each island is a normal section on its own art,
  over a still sunset.
- Phones get a lower resolution, fewer particles and fewer shader octaves, and island text sits at the top so the boat
  stays clear. Resolution also drops automatically if the GPU can't keep up.
- The canvas pauses once the opaque Events section covers it.

## Events

The organiser-supplied list lives in **`src/data/events.ts`**; edit that file to add or change an event.
Seven events are in it: Monopoly, Code Royale, AI Arcade (Day 1); Yukti 2.0, Mega Rush 2.0, Build with Gemma:
Agentic Edition (Day 2); Kernel Panic (Day 3). Wording is as supplied; only layout was normalised (en dashes in times,
the multi-line Mega Rush venue list joined with commas).

Event fields: name, clubs, description, venue, day, time. Optional: `posterUrl`, `registrationUrl`, `category`, `date`.
The UI only sees the `FestEvent` type (`src/types/event.ts`).

**The disk** (`EventRing.tsx`, `EventPoster.tsx`) is a CSS-3D cylinder of posters. The card at the front pops out
toward you. Rotate it by dragging or swiping (with inertia, snapping to a card), the arrows, the dots, a click on any
card, the left/right arrow keys, or a day tab. Clicking the front card opens its details. An event with a `posterUrl`
shows that image as-is; otherwise a poster is composed from its own name, clubs and time over its island's art.

Optional Google Sheet: set `EVENTS_SHEET_CSV_URL` to a CSV export of a *shared* sheet and it replaces the local list
(columns matched by name in `src/lib/events-parse.ts`, including a `Club` column). If that fetch fails the local list
is used. The original sheet link is not readable without sign-in (HTTP 401), which is why the data now lives in code.

## Content that is intentionally not invented

| Item | Where | State |
| --- | --- | --- |
| Registration link | `src/lib/site.ts` → `registrationUrl` | `null` → "Registration opening soon" |
| Social handles, email, phone | `src/lib/site.ts` | `null` → shown as "soon" |
| Event dates beyond the day, posters | `src/data/events.ts` | Absent → the day's date is shown; typographic posters |
| Hack2Future 2027 dates/tracks/prizes | n/a | Not shown. Figures in `MissionLog.tsx` are the **2026** edition, labelled as such, from hack2future.iiitdwd.ac.in |

## Art

`art-source/` holds the three supplied reference screenshots. `node scripts/prepare-art.mjs` crops them into
`public/art/` and derives the foreground layers (it uses the `sharp` package that ships with Next; nothing is added
to `package.json`). The sources are ~1250 px wide, so large screens look slightly soft; higher-resolution originals
(same aspect, same filenames) are the single biggest quality upgrade. Plate aspect ratios are in `WorldCanvas.tsx`
(`ASPECTS`) and the wheel's position in `world.glsl.ts` (`rotateWheel`).

## 3D models

The boat, astronaut, station and craft are hand-drawn SVG, not Sketchfab models. Rendering real glTF models needs a
3D library, which is outside this stack.

## Project layout

```
src/
  app/                 layout, page, globals.css
  components/
    layout/            nav, cursor, footer
    hero/ journey/     hero, about, pinned voyage + chapters
    hack2future/       mission log
    events/ cta/ ui/   poster disk, register, buttons, icons, text splitter
    scenes/            world (shader, WebGL), ocean (boat, particles), space
  data/                events (+ placeholders used only if the list is empty)
  hooks/ lib/ types/
```

## Credits

- Earth day, night and cloud maps: [Solar System Scope](https://www.solarsystemscope.com/textures/) (CC BY 4.0), based on NASA imagery. Normal and ocean masks from the three.js examples. Rebuild the web textures with `node scripts/prepare-earth.mjs` (sources go in `art-source/earth/`).
