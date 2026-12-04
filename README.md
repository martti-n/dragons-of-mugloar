# Dragons of Mugloar

A web app and a bot for both adventures on [dragonsofmugloar.com](https://dragonsofmugloar.com/):

- **Visual adventure:** a Vue app where you start a game, pick ads to solve, buy items and track score,
  gold and lives, with help deciding which ad to take.
- **Scripting adventure:** a command-line bot that plays on its own and passed 1000 points in all 20 games
  of its latest benchmark (lowest 7118, median 57063.5, highest 64971).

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
- Each mission shows its difficulty label (coloured by risk), success chance, expected reward (reward × success
  chance), turns left and how a success changes reputation. Likely traps (recognised by their wording) get a red
  label and a warning. The bot's pick is marked **Recommended** and pinned first. You can sort the rest by
  expected reward (the default), success chance, reward or expiry.
- The **shop** (bottom bar) sells healing potions and items, grouped by kind. Items raise your dragon's level.
- Under the shop button, the bar counts your dragon's **stats** (claws, fuel, plating, books, wings): +1 for each
  100-gold item of that kind, +2 for each 300-gold one. A stat still at 0 shows in red, since owning every kind
  keeps the board easy later in a game. The game API does not report stats, so they are counted from your purchases.
- The **reputation** popup (bottom bar) shows People, State and Underworld, estimated from your solves. Checking
  the real values costs a turn. It warns from State −8, since traps start to appear at −10.
- Every action spends a turn, and missions expire as turns pass, so the list refreshes after each one.
- A page refresh keeps your game. Restart asks before throwing away a game in progress.

## The bot

```sh
npm run bot                        # one game, every turn logged
npm run benchmark                  # 20 games: pass rate, score spread, success per label
npm run benchmark -- --games 100   # up to 100 games
npm run benchmark -- --no-items    # potions only
npm run benchmark -- --max-turns 500   # stop each game at this turn (default 300)
```

Each turn the bot, in order:

1. buys a healing potion if it has lost a life and can afford one,
2. buys a 300-gold item if it can still keep 50 gold for a potion, each time the one it has bought fewest
   times,
3. otherwise solves the recommended ad, skipping steals that would bring State reputation to −10.

It stops when the game is over or at turn 300. A game that ends with an unexpected error counts as 0 in the
benchmark, so errors cannot inflate the pass rate.

## How the bot chooses

The bot solves the ad with the best score:

```
score = reward × p − failureCost × (1 − p)
failureCost = 50 + the best reward × p on the board
```

`p` is the success rate measured for the ad's difficulty label.

- **Why a failure cost.** A failure costs a life: a 50-gold potion, plus the turn spent buying it, which is worth
  about what the best ad on the board would earn. Rewards grow with level, so the board prices that turn. Without
  it, a 150-gold "Risky" ad (41%) would beat a 40-gold "Piece of cake" (96%).
- **Why traps get a rule of their own.** Some ads look easy and pay well, but have failed every time they were
  tried. Their message says "super awesome", so the bot recognises them by that wording and rates them as certain
  failures. Reward cannot tell them apart, because ordinary rewards grow during a game too.
- **Why it watches State.** Steals lower State reputation, and from −10 traps fill about half the board. The bot
  adds up State from its own solves instead of spending a turn to read it.
- **Why it heals first.** A potion costs 50 gold, while losing the last life ends the game.
- **Why 300-gold items, in turn.** A 300-gold item gives 2 levels per turn spent shopping, a 100-gold one 1, and
  turns run out before gold does. From about turn 50 the board gets harder unless level keeps up with the turn,
  and only if the bot buys every kind of item: buying the same one over and over raises the level just as fast,
  but the easy ads dry up. The five kinds (claws, fuel, plating, books, wings) probably train separate
  attributes.

Ties go to the ad that expires sooner. Labels the game might add later are treated as risky.

The same evaluator serves the UI, so the recommended ad is the one the bot would solve. The score itself stays
internal: the player sees the expected reward and decides on the risk. The numbers behind these rules are under
[Measurements](#measurements).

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
  lib/          reputation helpers
  components/   game screens; ui/ holds generic building blocks (button, card, dialog, ...)
server/src/
  game-api/     client for the game API: requests, errors, decoding encrypted ads
  schemas/      Zod schemas: game API responses, our routes and the error body
  routes/       one Fastify route per file
  game/         game rules: the ad evaluator (pure function), how a success changes reputation, what each
                item does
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
  never raw palette colours or hex values, so a retheme is a change in one block. The generic components in
  `components/ui/` take only props and emits; game-aware components build on them and read the store.
- **Zod at both boundaries.** Route inputs are checked strictly: IDs must match `^[A-Za-z0-9]{1,32}$` because
  they end up in upstream URL paths. Game API responses are checked only for the fields the code uses, so a new
  upstream field does not break a running game.
- **Strategy as a pure function.** The evaluator scores ads from ad data alone, which keeps it easy to test.
  Rules that depend on lives, gold, State or past purchases live only in the bot.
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

| Bot                                              | Games | Reached 1000 | Min  | Median | Max   |
| ------------------------------------------------ | ----- | ------------ | ---- | ------ | ----- |
| Cheapest item each time, life penalty 300        | 100   | 100          | 2398 | 4273   | 5996  |
| One 300-gold item each time, failure cost, State | 36    | 36           | 3492 | ~6300  | 8398  |
| The five 300-gold items in turn (current)        | 20    | 20           | 7118 | 57064  | 64971 |
| 100-gold items in turn to turn 60, then 300-gold | 20    | 20           | 6233 | 30175  | 60192 |

All but the first row stopped each game at turn 300.

- **Item variety decides how long a game lasts.** With one item, every game died between turns 76 and 118. Rotating
  the 300-gold items, 11 of 20 games were alive at turn 300, at level 364–420; the rest died between turns 94 and
  168, behind on level. Since scores fall into these two groups, the median mostly shows which group is larger.
  Starting with 100-gold items kept 9 of 20 alive, no clear gain, so the bot sticks to 300-gold items.
- **No clear difference** (12 games each, one item): buying any affordable item, halving or doubling the failure
  cost. Healing up to 5 lives instead of 3 added about 1100 points.
- **Traps.** Over 100 fully recorded games, ads saying "super awesome" failed 263 of 263 times, each with the game's
  own trap message, which none of the other 6810 solves got. An earlier rule that flagged easy ads by high reward
  wrongly flagged 55% of them, because ordinary rewards grow with level.
- **Success rates** come from about 200 games and showed no clear change with level: level changes which ads
  appear, not how often an ad of a given label succeeds.
- **Rewards** grow with level, at about 6 × (level + 10) gold.

## Edit (4.12.26): the optimized bot

Long-game experiments found no score ceiling. A game that keeps its board easy can run indefinitely, so the bot now
plays for score over many turns, not only to pass 1000:

```sh
npm run bot -- --max-turns 100000
```

With the current strategy, one game reached about **1.66 billion points in roughly 3 hours**.

What changed, and why:

- **It rotates three items: fuel (`rf`), plating (`iron`) and books (`mtrix`).** How hard the late "Help
  defending" ads are follows roughly the dragon's third-best stat, not its total level. Three equally trained
  stats make all of the level count, while five make only part of it count. Up to turn 250, 10 of 10 games
  survived with these three items, against 5 of 10 with all five. Any three stats seem to work about as well:
  fuel and plating are not special.
- **It stops buying items once level reaches 1.3 × turn.** Level past what keeps the board easy only costs turns
  that could be spent solving. This is the lowest cap tested that kept every new ad easy to turn 1000. Over turns
  300–1000 it scored 33% more per turn than a cap of 1.5. Score then grows as about 1.6 × turn².

| Bot (to turn 1000)                     | Games | Reached turn 1000 | Score at turn 1000 |
| -------------------------------------- | ----- | ----------------- | ------------------ |
| `rf`, `iron`, `mtrix` in turn, cap 1.3 | 8     | 6                 | 1.54–1.62 million  |

In those 6 games every new ad was easy from turn 200, with no failed solves.

Also found:

- **An ad's difficulty label follows the dragon.** Each ad has its own hidden requirement, and the label is
  recalculated as the dragon levels; the reward stays fixed.
- **Task types follow a fixed schedule.** Small jobs appear first, then investigations, rescues and kills around
  turns 20–36, and from turn ~37 almost every ad is "Help defending". The early types depend only on total level.

## Browser support

The layout is responsive, from phone to desktop. Tested in Chrome and Firefox on desktop, and in Chrome and Safari
on an iPhone.

## Known limitations

- **A game lives in one browser tab.** A refresh restores it, but another tab or device cannot, because the game
  API has no endpoint to read a game's state.
- **Stats can lag after a timed-out action.** If a solve or purchase times out, the game API may still have
  applied it. The stats then catch up with the next action's response.
- **Why item variety matters is a hypothesis.** Rotating items measurably keeps the board easy, but the game does
  not show the attributes behind it.
- **The bot over-corrects at the trap level.** From State −10, traps fill about half the board, so the bot skips any
  ad that would leave State at −10 or lower. Once State is already there, that rule leaves only Investigate and
  Infiltrate ads, which raise it, and the bot takes them even at poor odds over a safe ad that leaves State alone.
- **The UI's recommendation ignores State.** The recommended ad can be a steal that brings traps on. Each card shows
  how a success changes reputation, and the reputation popup warns from State −8, so that call is left to the player.
- **The bot does not retry when rate-limited.** Long benchmarks can hit the game API's rate limit (HTTP 429), and the
  game in progress then ends with an error and counts as 0.
- **The sort dropdown misbehaves in Chrome DevTools device mode.** The native select does not work properly
  there, but works on the devices themselves.
- **No production setup.** The app runs only on the Vite dev server, which forwards `/api` to Fastify.
