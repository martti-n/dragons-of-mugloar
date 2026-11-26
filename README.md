# Dragons of Mugloar

A web app and a bot for both adventures on [dragonsofmugloar.com](https://dragonsofmugloar.com/).

## Requirements

Node 22.9 or later (see `.nvmrc`).

## Run

```sh
npm install
npm run dev
```

Open http://localhost:5173. The Vue client forwards `/api` requests to the Fastify server on port 3000.

Configuration is optional: copy `.env.example` to `.env` to change the port, the game API URL or the timeout.

## Test and check

```sh
npm test
npm run lint
npm run typecheck
```

Tests use recorded API responses and never call the live game API.
