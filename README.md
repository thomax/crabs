# A Cast of Crabs

A fun lil' game about moving crabs. Strategic multiplayer inspired by Worms and Lemmings.
Save as many of your crabs as possible (move from left to right) before the rising tide drowns them. Pick and play event cards to help your own crabs and wreck havoc on the other teams!

The game runs in any modern browser, equally well on mobile and desktop screens.

See below for details about scene and world.

## The game loop: Lobby -> Active -> Finished

1. Sign in/up
2. Start new match (redirects user to lobby)
3. While in the lobby: Have friends join with a code (each on their own devices)
4. While in the lobby: Players may change their team name
5. While in the lobby: Players may change their team color (tint for visually distinguishing crab teams)
6. Press start: Match goes in active state.
7. The phases of an active match: Sim -> Pick -> Play

### Sim

On first sim, all crabs for all teams are spawned at the leftmost end of the island.

All remaining crabs of all participating teams swarm toward the finish point (a ship, moored at the rightmost end of the screen). See crab movement below.

If a crab touches water, it instantly dies. If a crab suffers any kind of damage (e.g. from an explosion) it dies instantly. Dead crab sprites are removed.

Any queued event cards (from the previous play phase) are applied on crabs and scenery.

A sim phase lasts 10 seconds, cannot be interrupted by player input, and unfolds identically on the server and all clients. If a seed is needed for determining random events, that seed is set on the match object when match is created. This ensures any replays are the same.

At the end of a sim phase, the water level rises by a couple of pixels and any crabs caught in tide die and are removed. Note that the rising tide also raises the ship (finish point) by the same number of pixels.

### Pick

When the sim phase is done, all crab movement freezes and a semi transparent overlay announces the Pick phase. All players are presented with the same 4 event cards and may select 0, 1 or 2 of these cards. Players may choose the same cards, in which case they will both/all be able to use these cards in the play phase.

A pick phase lasts for 15 seconds, or until all players have chosen their cards (whichever comes first).

### Play

When the pick phase is done, the overlay remains in place and it's time to play the event cards picked in the previous phase. This happens in this order:

- Select an event card.
- Decide _where_ on the screen the event takes place (this is only applicable for Area of Effect event cards). The player performs this action by clicking/tapping the screen after having selected the card. This is the event card _target_ (see Event Cards below) .
- Decide _when_ (during the next sim phase) the event will take place. Called _queuedAt_ and measured in milliseconds. For input, we use a horizontal slider representing the 10 seconds (10000 milliseconds) timeline of the upcoming sim phase. This is when the cards effect takes place within the next sim phase. The _duration_ is usually until the current sim phase ends, but might also be permanent (see Event Cards below).

Cards not played during this phase do not carry over to the next play phase, they are lost.

A play phase lasts for 15 seconds, or until all players have played their cards (whichever comes first).

With event cards queued up, the next sim phase can begin.

6. The match is finished when all crabs are either dead or safe on the ship. This typically happens within 5-10 rounds of sim/pick/play. Each teams score is presented. There's a call-to-action button to play another match. On scoring points, see below.

## Crab movement

Crabs move toward the finish point (left or right) across any surface, including other crabs. They climb straight up walls and other crabs of any height, but not along overhangs: a crab that meets an overhang waits under it. A crab will never, on it's own accord, move into water.

## Scoring points

Points are allotted to teams using these rules:

- The first crab to reach the finish point scores its team 100 points, the next scores 80, then 60, and so on until the 5th crab scores 20 points.
- Bonus 50 points to the last crab reaching the finish point.
- Bonus 50 points to the team with most crabs having finished.

## Scene / world

The size of the scene is 2560px × 1440px (landscape), but resizes to fit on the client screen (to avoid the need for scrolling/panning). The terrain (the island, upon which the match is played) is randomly selected from a number of maps. A map consists of a png image file, where the terrain is opaque and the non-terrain is transparent. Terrain may change due to event cards (explosions, bridges, etc).

In order for a client to truthfully render the simulation, a snapshot of the world must be synced to the clients before each sim phase: The current terrain shape. Coordinates for all crabs. The water level.

We use PixiJS for rendering match state on the clients. We use Rapier for game physics.

## Configuration/options

For varied gameplay, these parameters should be clearly defined and easily adjusted:

- Number of crabs on each team at match start (default 10)
- Crab movement speed (default 30 px/s)
- How fast the tide rises (default 18 px per sim phase)
- Length of sim, pick and play phases (default 10, 15 and 15 seconds)
- Rules for scoring
- Change sprites/graphics for crabs, ship, cards and scenery
- Add sound
- Introduce new event cards

## Event Cards, examples. The exact definitions stored in the dataset.

### Rush

Target: All crabs in own team.
Effect: Double movement speed
Duration: From queuedAt until end of current sim phase.

### Bridge

Target: Area on screen
Effect: Add terrain, in the defined shape.
Duration: Permanent, i.w. the rest of the match.

### Bag of bricks

Target: Point at the of the screen, somewhere on the x-axis
Effect: A sprite representing a bag of bricks appears. All crabs it passes through on the way to ground, die. The bag the disappears.
Duration: It takes about 3 seconds to travel from top of screen to the ground (depending on distance)

### Glue

Target: All crabs in area
Effect: Half movement speed
Duration: From queuedAt until end of current sim phase.

### Pulse

Target: Point on screen
Effect: All crabs in 50px × 50px area are thrown away in the opposite direction of the point selected. The take no damage.
Duration: Instant, at queuedAt

### Dynamite

Target: All crabs in area
Effect: Explode and die.
Duration: Instant, at queuedAt

### Spawn

Target: All crabs in area
Effect: Spawn a new crab (on the same team) for each crab in area
Duration: Instant, at queuedAt

### Burrow

Target: All crabs in area
Effect: Gain the ability to move _through_ terrain, removing the terrain while doing so.
Duration: From queuedAt until end of current sim phase.

## Developer stuff

### What does it run on?

- [Svelte](https://svelte.dev/docs/svelte/overview) with [routing](https://github.com/EmilTholin/svelte-routing) (not Sveltekit)
- [Express server](https://expressjs.com/en/starter/installing.html)
- [Sanity hosted database](https://www.sanity.io) and content editor
- OAuth using Passport middleware, and Google as auth provider.
- [Bootstrap](https://getbootstrap.com/docs/5.3/getting-started/introduction/) and [Bootswatch](https://bootswatch.com/)
- [PixieJS](https://pixijs.com/) for rendering
- [Rapier](https://rapier.rs/docs/) for physics

### Architecture

```
  Frontend (Svelte)
       |
       |
  Backend (Express)
       |
       |
  Hosted database (Sanity) ---- Content Editor (Sanity Studio)
```

### Usage

- [Create a new repo](https://github.com/new?template_name=svelte-express-sanity-oauth-template&template_owner=thomax) from this template or run `git clone https://github.com/thomax/svelte-express-sanity-oauth-template.git` in your terminal
- Create a project on the free developer license over at [Sanity](https://www.sanity.io/manage?new-project)
- Create local `.env` files based on the `.env.example` files
  - In `backend/.env` you need
    - OAuth client id and client secret. Get them at [Google Cloud Console](https://console.cloud.google.com/) or another OAuth provider of your preference.
    - Sanity project id, dataset name and a secret token to let the backend edit data. Get these at [Sanity.io](https://www.sanity.io/manage).
  - In `sanity-studio/.env` you need need the project id and dataset name
- Oh yeah, and while you're at [Sanity.io](https://www.sanity.io/manage), under the API tab for you project, make sure to enable CORS origin for `http://localhost:3000` (the express server needs access).
- In your terminal, run `npm install && npm run dev` in the `frontend`, `backend` and `sanity-studio` folders.
- Point your browser to http://localhost:5173 and you're off!

### When schema or queries change

1. In `sanity-studio`, run `npm run typegen`. This regenerates `backend/src/shared/sanity.types.ts` and syncs `backend/src/shared` to `frontend/src/shared`. Don't edit either copy by hand.
2. Run `npm run typecheck` in `backend` and `npm run check` in `frontend` to find code that no longer matches the new types.

## FAQ

Q: Why is the UI in the frontend so ugly?

A: Because its bones are bare
