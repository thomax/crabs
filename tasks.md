## MVP tasks, in order

### 1. Unblock and lay foundations

1. **Fix and extend the `match` schema.** `worldState` and `score` are objects without `fields`, so the Studio and `npm run typegen` fail right now. Add:
   - ✅`players[]` as objects: user ref, `teamName`, `teamColor`, `pickedCards`, `playedCards` [{card, target, queuedAt}], `isDone`
   - ✅`round`, `phaseEndsAt`, `offeredCards`
   - ✅`worldState`: terrain mask, waterLevel, ship, crabs, safe crabs in finish order
   - ✅`score[]`: team, points, crabs safe

2. **`gameConfig` singleton** in Studio, with the same defaults in code:
   - ✅crabs per team 10, crab speed 30 px/s, tide rise 18 px per sim
   - ✅sim/pick/play lengths 10/15/15 s, 4 cards offered, max 2 picks
   - ✅scoring: finish points 100/80/60/40/20, last-crab bonus 50, most-crabs bonus 50
   - ✅ gravity, crab size, etc
   - ✅sprites for crab, ship, background
3. **`map` document type:**
   - ✅name, terrain PNG (opaque = terrain), initial water level, availability
4. **Extend `eventCard`:**

- ✅add `effect` (`speed`, `add-terrain`, `drop-object`, `impulse`, `kill`, `spawn`, `burrow`), effect params (`speedMultiplier`, `force`, `fallSpeed`, `removesTerrain`), a card `image` and an in-world `sprite`. A new event card is then just a new document that reuses an effect. Only a new effect needs code.

5.✅ **Fill in effect and params on the 8 eventCard documents.**

6.✅ **Create `backend/src/shared/`** for code used by both server and client (types, constants, sim). It's written once in the backend and synced to `frontend/src/shared/`:

- **Sync script:** runs from the frontend's `predev` and `prebuild`, and skips quietly when `../backend` isn't there.
- **Commit the copy**, as with `sanity.types.ts`, so a host that only checks out `frontend/` still builds.
- **Keep it fresh in dev:** run the sync in watch mode alongside `vite`, or point a dev-only Vite alias at `../backend/src/shared`.
- **Self-contained and browser-safe:** never import from the rest of the backend (no `express`, `@sanity/client`, `dotenv` or `node:*`). Imports stay inside the folder or go to packages both sides install.
- **Erasable TypeScript only** (no enums, namespaces or parameter properties), since Node runs it by stripping types. Imports use explicit `.ts` extensions, so the frontend tsconfig needs `allowImportingTsExtensions`.
- **Pin Rapier to the exact same version** in both `package.json` files (no `^`). Two Rapier versions can simulate differently.
- **Mark the copy as generated:** a header or folder README saying "generated, edit `backend/src/shared`".
- Move `matchStates`/`matchPhases` there and point the typegen output there, so the sync replaces typegen's own copy step. Run typegen and fix the type errors.

7. ✅**Separate origins from env.** Frontend and backend may run on different hosts:
   - The frontend reads `VITE_SERVER_ORIGIN` instead of the hardcoded `localhost:3000`.
   - The backend reads `FRONTEND_ORIGIN` (for CORS and the post-login redirect), plus `SERVER_ORIGIN` and `PORT`. The OAuth callback URL is built from `SERVER_ORIGIN`.
   - In production, put both on subdomains of one domain, such as `app.` and `api.`. If they're on unrelated domains, the session cookie is third-party, Safari blocks it, and login fails on iPhones.

### 2. Temporary assets

8. Make and upload in Studio:
   ✅ a crab sprite (so tinting works)
   ✅ a ship sprite
   ✅pile of bricks and 8 card images.
   ✅Add 1 map as 2560×1440 PNGs: an island from left to right with dips that flood, whose right end reaches the ship.

### 3. Simulation core (`shared/`, identical on server and clients)

9.✅ **Deterministic stepping.** Use `@dimforge/rapier2d-deterministic-compat` with a fixed timestep. Sim code must not use `Math.random`, `Date` or transcendental `Math.*` functions, whose results can differ between engines (e.g. iOS Safari vs Node). Server and clients both build a fresh world from the snapshot at the start of every sim.

10. ✅**Seeded PRNG** from `seed` + round, used for map choice, spawn positions and offered cards.

11. ✅**Terrain:** - convert the map PNG to a mask (decoded on the server, e.g. with `pngjs`) - add/remove-area operations - compressed (de)serialization for `worldState` - Rapier colliders built from the mask, rebuilt locally when terrain changes

12. ✅**Initial world:** spawn the crabs per team at the leftmost end of the island with a seeded spread. Set the water at the map's level and moor the ship at the right edge, on the water.

13. ✅**Crab movement:** head left or right toward the finish point across any surface, with gravity. Crabs climb straight up terrain and other crabs of any height, and wait under overhangs. They never step into water: they wait at the edge, or wherever they're blocked.

14. ✅**Water and ship:** a crab touching water dies, and any damage kills instantly. A crab touching the ship is safe: it leaves the world and its finish order is recorded.

15. ✅**`runSim(worldState, queuedEvents, config, seed, round)`:** - Applies queued event cards at `queuedAt` in a fixed order. The area is `areaDimensions` centred on the target. - Effects with `duration: phase` end with the sim. - At the end, the tide and ship rise and crabs below the new water level die. - Returns the end snapshot plus an event log, and can be stepped frame by frame for client playback.

### 4. Server game loop (Express)

16. ✅**Create/join:** set `seed` when a match is created. Add a `players[]` entry with a default team name and the next free team color. Allow leaving only in the lobby

17. ✅**Start:** replace `POST /matches/:id/state` with `POST /matches/:id/start`, allowed only for players and only from the lobby.
    - Today any logged-in user can set any state, and the endpoint drops `phase`. That's why "Let's play!" shows "Unknown active state".
    - On start, load `gameConfig`, the published eventCards and a random map into server memory for this match. Clients get that same copy from the server (sent on the match stream when they connect), so an edit in Studio mid-match can't put them out of step with the server.
    - Build the initial `worldState`, and set `active`/`sim`, round 1, `startedAt` and the phase times.

18. ✅**Phase loop:** keep running matches in server memory, with Sanity for persistence and broadcast. Cycle sim → pick → play on config timers; this replaces the unused `nextMatchState`. The server sim runs when the sim phase starts, but `worldState` keeps the start snapshot until the phase ends, because clients need it. Only then is the end snapshot written.

19. ✅**Finish and score:** after each sim, the match is `finished` when no crabs are alive or max rounds is reached. Set `finishedAt`, unset `phase` and compute `score`:
    - finish points go to the first 5 safe crabs
    - the last-crab bonus goes to the last crab to reach the ship
    - the most-crabs bonus goes to the team(s) with the most safe crabs

20. ✅**Matches run only while someone is watching.** A match is loaded into server memory when a player opens its stream or sends a pick/play, if it's `active` in Sanity but not running. It stops about 30 s after the last player disconnects. On resume, the current phase restarts with its full duration; a sim phase replays from its start snapshot. Missed time is never caught up.

### 5. Client rendering (PixiJS)

21. **`Scene` component** (pixi.js v8): scales the 2560×1440 world to fit, letterboxed, and follows resize and rotation. It has layers for background, terrain, water, ship, crabs, effects and overlay, and maps pointer/touch to world coordinates. It replaces the JSON dump in `Active.svelte`.
22. **Render `worldState`:** terrain (the map image cut by the mask), water at `waterLevel`, the ship, and crabs tinted by `teamColor`. Dead crabs are removed.
23. **Sim playback:** rebuild the world from `worldState` + `queuedEvents` and step `runSim` in real time from `phaseStartedAt`. After a reload or late arrival, fast-forward. Hold the last frame until the server's end snapshot arrives, then switch to it.
24. **Desync check:** compare a hash of the local end-of-sim snapshot with the server's, and log mismatches.
25. **HUD:** countdown to `phaseEndsAt`, round number, a team legend (name, color, crabs alive/safe), and the semi-transparent overlay announcing Pick and Play.

### 6. Lobby, pick, play, finished

26. **Lobby:**
    - Show the join code, link and QR code (the `slug` field's description promises one).
    - Give non-players who arrive by link a Join button. Today they see "Let's play!" without being in the match.
    - List teams in their team colors, and let players edit their own team name and color (saved as the user's default).
27. **Login flow:** after Google login, return to the page the user came from, such as a shared match link. Today it always goes to `/`. Add logout.
28. **Pick (server):** draw 4 distinct offered cards, seeded. `POST …/picks` checks the phase, that the caller is a player, at most 2 picks, and only offered cards. Add a Done action, and advance early when all players are done.
29. **Pick (UI):** show the offered cards (name, image, description). Players select 0–2, saved on every change, then press Done. Show who's done.
30. **Play (server):**
    - `POST …/plays` {card, target, queuedAt} checks the card was picked and not yet played, the target is inside the scene, and `queuedAt` is within the sim length.
    - Add a Done action. Players without cards count as done, and the phase advances early when everyone is done.
    - When the phase ends, build `queuedEvents` (by `queuedAt`, then player order) and discard unplayed cards.
31. **Play (UI):** select a card, then tap the scene to set its target. Show a preview of `areaDimensions`; Bag of bricks uses x only, and `crabs-team` cards need no target. Then set `queuedAt` on a slider over the sim timeline and confirm. Show your queued cards and a Done button.
32. **Finished:** a scoreboard (team, points, crabs safe) replaces the JSON dump. "Play again" creates a new match and sets `nextMatch`, so the other players get a Join button.

### 7. Event cards (each is an effect in `runSim` plus a placeholder visual; simplest first)

33. **Rush:** own team moves at 2× speed from `queuedAt` until the sim ends.
34. **Glue:** crabs in the 50×50 area move at 0.5× speed until the sim ends.
35. **Dynamite:** crabs in the 30×30 area die, and the terrain there is removed.
36. **Bridge:** adds a 200×10 piece of terrain centred on the target. It's permanent and stays in `worldState`.
37. **Spawn:** adds one new same-team crab next to each crab in the area.
38. **Pulse:** crabs in the 50×50 area are thrown away from the target point and take no damage.
39. **Bag of bricks:** a 40×40 sprite drops from the top at the target's x, taking about 3 s to reach the ground. It kills every crab it passes through, then disappears.
40. **Burrow:** crabs in the 20×20 area move through terrain, removing it, until the sim ends.

### 8. Multiplayer on separate devices

41. **Deploy:** the frontend can go on any static host, Vercel included. The backend needs one long-running Node instance (e.g. Render, Fly.io or Railway, not serverless), since the phase loop is in memory and SSE needs long-lived connections. Serve over HTTPS and register the Google OAuth redirect URI. Set `cookie.secure` with `trust proxy`, and use a persistent session store (the default in-memory store logs everyone out on every restart). Also run `sanity deploy` so the config can be edited from anywhere.
42. **Mobile:** a full-viewport match layout (drop the dev margin and gold border on `body`), `touch-action: none` on the canvas, a "rotate to landscape" hint, and card UI that fits a phone.
43. **Privacy:** `/users` returns full user documents, so any logged-in user can read other players' emails. Return only name and team name.
44. **Playtest** on 2–4 devices and tune the config defaults until matches end in 5–10 rounds.

After task 25 a match plays out end to end without cards. After 32 the full Lobby → Active → Finished loop works, and 33–40 add the cards. Sound, final art and replays are left out, per your MVP definition.

## Assumptions (tell me if any are wrong)

- **Game loop:** the Express backend runs it and the authoritative sim. If so, the schema descriptions saying "managed by a serverless function" are out of date.
- **Sim length:** 10 s, matching the Configuration default and the slider. The Sim section says 15 s.
- **Teams:** team name and color are set per match, defaulting to the player's last choice. Any player in the lobby can press start, and starting alone is allowed for testing.
- **Cards:** the 4 offered cards are distinct and drawn from all published eventCards, and bridges are horizontal only.

## Decisions

- **Crab speed:** 30 px/s. Crossing the 2560 px scene then takes about 8–9 sim phases, within the README's 5–10 rounds.
