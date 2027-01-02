# Would You

The Discord bot behind Would You Rather, Never Have I Ever, Truth or Dare, Most Likely To, Higher or Lower and daily questions.

```
Discord ──websocket──> gateway ──signed HTTP──> interactions ──> Postgres
Discord ──interactions endpoint (HTTP)────────> interactions ──> nirn-proxy ──> Discord API
QStash  ──daily messages──────────────────────> interactions
```

| Folder              | What it is                                                                                   |
| ------------------- | -------------------------------------------------------------------------------------------- |
| `apps/gateway`      | Holds the Discord connection for every shard and forwards events. No bot logic, no database. |
| `apps/interactions` | Commands, buttons, settings, daily messages, welcomes and server logs.                       |
| `apps/migrate`      | Copies the old MongoDB into Postgres and checks the result.                                  |
| `apps/website`      | wouldyoubot.gg: pages, blog, login, Premium checkout and the Stripe webhook.                 |
| `packages/database` | Drizzle schemas, migrations and repositories.                                                |
| `packages/billing`  | Reads Stripe subscriptions and turns Premium on and off.                                     |
| `packages/domain`   | Shared types and rules.                                                                      |
| `packages/events`   | The signed events between the services.                                                      |
| `packages/content`  | Questions, translations and fonts.                                                           |

## Run it locally

You need Node 24, pnpm and Docker.

```sh
pnpm install
cp .env.example .env
pnpm db:up
pnpm db:migrate
pnpm --filter @would-you/migrate seed
pnpm commands:register
pnpm dev
```

Fill in the first four values of `.env` before registering the commands. `pnpm commands:register` is only needed once, it also copies the emojis to your test bot. After that the bot updates its commands when it starts. `GATEWAY_FORWARD_SECRET` is `whsec_` followed by 32 random bytes in base64: `echo "whsec_$(openssl rand -base64 32)"`.

Without QStash keys, daily messages use an in-memory queue.

`pnpm lint`, `pnpm check-types` and `pnpm test` check everything. The tests need the local Postgres.

## More

- [Deployment and moving over from the old bot](docs/deployment.md)
- [Sharding and memory](docs/sharding.md)
- [What changed from the old bot](docs/changes.md)
