# Dragons of Mugloar

A web app and a bot for both adventures on [dragonsofmugloar.com](https://dragonsofmugloar.com/):

- **Visual adventure:** a Vue app where you start a game, pick ads to solve, buy items and track score,
  gold and lives, with help deciding which ad to take.
- **Scripting adventure:** a command-line bot that plays on its own and passed 1000 points in 169 of 170
  benchmark games.

## Stack

- **Client:** Vue 3, Pinia, Tailwind CSS
- **Server:** Node 22, Fastify, Zod
- **Tests:** Vitest, Vue Test Utils

TypeScript throughout, in one npm workspace.

## Quick start

Requires Node 22.9 or later (see `.nvmrc`). Run both commands in the project root:

```sh
npm install   # installs the client and the server (npm workspaces)
npm run dev   # starts both: the Vue client on :5173, the Fastify server on :3000
```

Open http://localhost:5173. Vite forwards `/api` requests to the Fastify server.

Configuration is optional: copy `.env.example` to `.env` to change the port, the game API URL or the timeout.

## Playing

- **Start game**, then pick a mission (an ad in the game API) and press **Solve**. A success earns gold and
  score; a failure costs a life.
- Each mission shows its difficulty label (coloured by risk), an estimated success chance and how many turns it
  has left. Likely traps (an easy label with a high reward) get a red label and a warning. The mission with the
  best expected value is marked **Recommended** and pinned first. You can sort the rest by success chance,
  reward or expiry.
- The **shop** (bag icon in the bottom bar) sells healing potions and items. Items raise your dragon's level.
- Every action spends a turn, and missions expire as turns pass, so the list refreshes after each one.
- A page refresh keeps your game. Restart asks before throwing away a game in progress.

## The bot

```sh
npm run bot                        # one game, every turn logged
npm run benchmark                  # 20 games: pass rate, score spread, success per label
npm run benchmark -- --games 100   # up to 100 games
npm run benchmark -- --no-items    # potions only
```

Each turn the bot, in order:

1. buys a healing potion if it has lost a life and can afford one,
2. buys the cheapest item if it can do so and still keep 50 gold for a potion,
3. otherwise solves the recommended ad.

It stops when the game is over. A game that ends with an unexpected error counts as 0 in the benchmark, so
errors cannot inflate the pass rate.

**Benchmark results** (four runs, items on):

| Games | Reached 1000 | Min  | Median | Max  |
| ----- | ------------ | ---- | ------ | ---- |
| 20    | 20/20        | 1911 | 3850   | 4591 |
| 30    | 30/30        | 1117 | 3532   | 5724 |
| 20    | 20/20        | 1336 | 3364   | 5650 |
| 100   | 99/100       | 976  | 3397   | 5454 |

169 of 170 games passed 1000. The one miss ended at 976.

## How the bot chooses

Before writing the strategy I measured the game: 20 games and 1385 solves, deliberately spread across all
eleven difficulty labels. The findings shaped the evaluator:

- **Labels are honest, mostly.** Success rates range from 100% ("Sure thing") down to 4% ("Suicide mission").
  "Impossible" never succeeded (0 of 238).
- **High rewards on easy ads are a trap.** "Sure thing", "Piece of cake" and "Walk in the park" ads paying 135
  gold or more failed every time (0 of 73), while the same labels below that are the safest ads in the game.
  The evaluator rates them at 0%.
- **A failure costs more than its reward.** Plain expected value (`reward × p`) would pick a 150-gold "Risky"
  ad (about 57) over a 40-gold "Piece of cake" (about 39). Each ad is therefore scored as
  `reward × p − 300 × (1 − p)`, where 300 is what a lost life costs. Losing the last life ends the game, and
  no turn limit was seen, so playing safely and slowly is the better trade.
- **Healing alone is strong.** Even the deliberately risky measurement run reached 1000 in 18 of 20 games
  by buying a potion whenever it lost a life.

Ties go to the ad that expires sooner. Labels the game might add later are treated as risky.

The same evaluator serves the UI: the server adds the success chance, expected value and recommendation to
every ad, so the advice the player sees is the logic the bot plays by.

## How it works

```
Vue app (client/)  ──/api──>  Fastify server (server/)  ──>  Dragons of Mugloar API
  Pinia store                   input validation, timeouts,
  components                    error mapping, ad evaluator
                                       │
                                Bot CLI (server/src/bot/): same API client and evaluator
```

```
client/src/
  main.css      design tokens (colours, radii, shadows) and base styles
  api/          client for our own endpoints, with its response types
  stores/       Pinia game store and the session snapshot
  composables/  ad sorting
  components/   game screens; ui/ holds generic building blocks (button, card, dialog, ...)
server/src/
  game-api/     client for the game API: requests, errors, decoding encrypted ads
  schemas/      Zod schemas: game API responses, our routes and the error body
  routes/       one Fastify route per file
  evaluator.ts  scores ads (pure function)
  bot/          game loop, purchase strategy and the CLI
```

## Design decisions

- **The browser talks only to our server.** The Fastify server validates every ID, applies timeouts and turns
  every failure into a fixed `{ code, message }`, so upstream HTML error pages and stack traces never reach
  the UI. The UI depends on a contract I own, and the bot reuses the same game API client.
- **The server is stateless.** The game API owns the game; a copy would be a second source of truth. The client
  keeps the `gameId` and saves a snapshot to `sessionStorage`, so a refresh resumes the game.
- **One upstream call per route.** After a solve or a purchase the client fetches the ads itself. A route that
  combined both could half-succeed: the turn spent, but its result lost to a failed ad fetch.
- **No automatic retries.** Solve and buy are not idempotent. If a request times out after the game applied
  it, retrying a purchase could buy the item twice, and retrying a solve would report a failure for an ad
  that was in fact solved. The player sees the error and decides.
- **One store, one game phase.** The Pinia store holds `status` (`idle`, `playing`, `gameOver`), a separate
  `isBusy` flag and an `error`. The screen follows the phase only, so a running request never flashes another
  screen, and every action is disabled while one is in flight.
- **Design tokens in one file.** `main.css` defines the colours, radii and shadows as roles (`bg-primary`,
  `text-muted-foreground`, `rounded-card`) on top of Tailwind's palette. Components use only these roles,
  never raw palette colours or hex values, so a retheme is a change in one block. Six generic components in
  `components/ui/` (button, card, dialog, drawer, pill, stat) take only props and emits; game-aware components
  build on them and read the store.
- **Zod at both boundaries.** Route inputs are checked strictly: IDs must match `^[A-Za-z0-9]{1,32}$` because
  they end up in upstream URL paths. Game API responses are checked only for the fields the code uses, so a new
  upstream field does not break a running game.
- **Strategy as a pure function.** The evaluator scores ads from ad data alone, which keeps it easy to test.
  Rules that depend on lives and gold live only in the bot.
- **Deliberately not used:** TanStack Query (actions change the session, there is nothing to cache), a UI
  component library (a few small components of my own), a database.

## Testing

```sh
npm test
npm run lint
npm run typecheck
```

- **Server:** the evaluator, the purchase strategy and the bot loop; the game API client against recorded
  responses; every route and every error mapping through Fastify `inject()`, including checks that no upstream
  text leaks into a response.
- **Client:** the store (actions, partial responses, errors, refresh), the API client, ad sorting, and the main
  user flows through the whole app with Vue Test Utils.

Tests use recorded API responses and never call the live game API.

## Browser support

Tested in Chrome and Firefox on desktop, and in Chrome and Safari on an iPhone.

## Known limitations

- **A game lives in one browser tab.** A refresh restores it, but another tab or device cannot, because the game
  API has no endpoint to read a game's state.
- **Stats can lag after a timed-out action.** If a solve or purchase times out, the game API may still have
  applied it. The stats then catch up with the next action's response.
- **What level does is unknown.** Items raise the level, and the bot scores higher when it buys them
  (a separate 20-game comparison: median 4077 with items, 2769 with potions only). Whether level changes the
  success rates was not measured, so the success chance shown on an ad ignores it.
- **The second encryption type is unconfirmed.** Base64 ads are verified. The second type is assumed to be
  ROT13 from one observed label; it is rare and has not been confirmed by a solve.
- **No production setup.** The app runs only on the Vite dev server, which forwards `/api` to Fastify.

## Next steps for production

- Serve the built client from Fastify (or a reverse proxy) and add a production start script.
- Persist game sessions on the server, so games survive across devices and the UI can give advice that depends
  on lives and gold, such as when to buy.
- Generate the client's API types from an OpenAPI spec built from the existing Zod route schemas.
- Rate limiting, health checks, structured log shipping and error tracking on the server.
- End-to-end tests across browsers in CI.
