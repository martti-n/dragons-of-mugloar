# Dragons of Mugloar

A web app and a bot for both adventures on [dragonsofmugloar.com](https://dragonsofmugloar.com/):

- **Visual adventure:** a Vue app where you start a game, pick ads to solve, buy items and track score,
  gold and lives, with help deciding which ad to take.
- **Scripting adventure:** a command-line bot that plays on its own and passed 1000 points in all 100 games
  of its latest benchmark (lowest 2398, median 4273).

## Stack

- **Client:** Vue 3, Pinia, Tailwind CSS
- **Server:** Node 22, Fastify, Zod
- **Tests:** Vitest, Vue Test Utils

TypeScript throughout, in one npm workspace.

## Quick start

Requires Node 22.13 or later (see `.nvmrc`). Run both commands in the project root:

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
  has left. Likely traps (recognised by their wording) get a red label and a warning. The mission with the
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
npm run benchmark -- --life-penalty 150   # what a lost life costs when scoring ads (default 300)
```

Each turn the bot, in order:

1. buys a healing potion if it has lost a life and can afford one,
2. buys the cheapest item if it can do so and still keep 50 gold for a potion,
3. otherwise solves the recommended ad.

It stops when the game is over. A game that ends with an unexpected error counts as 0 in the benchmark, so
errors cannot inflate the pass rate.

## How the bot chooses

The bot solves the ad with the best expected value:

```
expectedValue = reward × p − lifePenalty × (1 − p)
```

`p` is the success rate measured for the ad's difficulty label, and `lifePenalty` is what a lost life costs
(300 by default).

- **Why a penalty.** Scoring by `reward × p` alone ignores that a failure costs a life, and losing the last one ends
  the game. For example, a 150-gold "Risky" ad (41%) would beat a 40-gold "Piece of cake" (96%) by 62 to 38. With
  the penalty they come to −116 and 26, so the safe ad wins. The default is a cautious choice, not a tuned optimum.
- **Why traps get a rule of their own.** Some ads look easy and pay well, but have failed every time they were
  tried. Their message says "super awesome", so the bot recognises them by that wording and rates them as certain
  failures. Reward cannot tell them apart, because ordinary rewards grow during a game too.
- **Why it heals first.** A potion costs 50 gold, while losing the last life ends the game.
- **Why it buys the cheapest items.** While playing by hand I noticed that a 100-gold item raises the level by 1 and
  a 300-gold item by 2, so the cheap ones give more levels for the same gold. They do cost more turns.

Ties go to the ad that expires sooner. Labels the game might add later are treated as risky.

The numbers behind these rules are under [Measurements](#measurements).

The same evaluator serves the UI: the server adds the success chance, expected value and recommendation to
every ad, so by default the bot plays by the advice the player sees.

## Architecture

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

## Measurements

| Run                            | Games | Reached 1000 | Min  | Median              | Max  |
| ------------------------------ | ----- | ------------ | ---- | ------------------- | ---- |
| Old trap rule, items           | 170   | 169          | 976  | 3364-3850 (per run) | 5724 |
| New trap rule, items, recorded | 50    | 50           | 3095 | 4234                | 5934 |
| New trap rule, potions only    | 50    | 50           | 1854 | 2965                | 3606 |
| New trap rule, items, later    | 100   | 100          | 2614 | 4347.5              | 6220 |
| Updated success rates, items   | 100   | 100          | 2398 | 4273                | 5996 |

Only the last run used the current success rates and its own success rates were similar; it kept the new trap rule. "Recorded games" below means
the 50 recorded games with items and the 50 with potions only, for which every ad list and action was saved.

One potions-only game hit an API timeout at 2938 points and is counted as passed; the benchmark command would score
it 0. The old and new runs were played at different times, so the trap rule may not explain the whole difference.

- **Finding the traps.** "Easy" ads are "Sure thing", "Piece of cake" and "Walk in the park". In my first
  measurement (20 games, 1385 solves) every easy ad paying 135 gold or more failed (0 of 73), so I treated them all
  as traps. Playing by hand showed that later in a game many such ads are ordinary ones whose rewards have grown,
  and that the real traps share a wording. In the 50 recorded games with items, 858 of the 1560 ads the old rule would
  have flagged (55%) were not traps. Over the 100 recorded games, "super awesome" ads failed 263 of 263 times, each with
  the game's own trap message, which none of the other 6810 solves got.
- **Success rates.** The evaluator's rates are calculated over the 200 games with the new trap rule that were played
  before the last run. "Sure thing" uses only the recorded games, because the later run did not separate traps from
  other ads. Success rates showed no clear change with level.
- **Games get harder.** There is no hard turn limit, but easy ads run out: with items, 89% of the ad lists had an
  easy non-trap ad at turns 40-49, 10% at 60-69 and none from turn 70.

## Browser support

The layout is responsive, from phone to desktop. Tested in Chrome and Firefox on desktop, and in Chrome and Safari
on an iPhone.

## Known limitations

- **A game lives in one browser tab.** A refresh restores it, but another tab or device cannot, because the game
  API has no endpoint to read a game's state.
- **Stats can lag after a timed-out action.** If a solve or purchase times out, the game API may still have
  applied it. The stats then catch up with the next action's response.
- **What level does is unproven.** The bot scores higher when it buys items, but the success chance shown on an ad
  ignores level, since success rates showed no clear change with it.
- **The second encryption type is unconfirmed.** Base64 ads are verified. The second type is assumed to be
  ROT13 from one observed label; it is rare and has not been confirmed by a solve.
- **No production setup.** The app runs only on the Vite dev server, which forwards `/api` to Fastify.
