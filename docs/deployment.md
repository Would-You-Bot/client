# Deployment

`compose.production.yml` runs the gateway, the interactions service and [davfsa/nirn-proxy](https://github.com/davfsa/nirn-proxy), a maintained fork of the archived `germanoeich/nirn-proxy`. Every Discord API call goes through the proxy.

```sh
docker compose -f compose.production.yml --profile gateway up -d --build
```

It reads its settings from `.env` next to the file. Without `--profile gateway`, or `COMPOSE_PROFILES=gateway` in `.env`, the bot does not connect to Discord.

The interactions service listens on port 3000 inside the Docker network. In Dokploy add the domain to the service `interactions` with port 3000. These paths must be reachable:

| Path                                   | Caller                                    |
| -------------------------------------- | ----------------------------------------- |
| `/interactions`                        | Discord                                   |
| `/daily/deliveries`, `/daily/messages` | QStash and the service itself             |
| `/api/stats`                           | Anyone, see [server count](#server-count) |
| `/votes/topgg`, `/votes/dscbot`        | top.gg and dsc.bot                        |

Keep `/gateway/events` private. Requests to it must be signed, but nothing outside needs it.

## Settings

| Variable                                                                              | Needed for                                                                                                                 |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN`, `DISCORD_APPLICATION_ID`, `DISCORD_PUBLIC_KEY`                       | The bot                                                                                                                    |
| `GATEWAY_FORWARD_SECRET`                                                              | Signing events between the two services                                                                                    |
| `DATABASE_URL`                                                                        | Postgres. On PlanetScale use the direct connection (port 5432), because migrations take a session lock                     |
| `PUBLIC_URL`, `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY` | Daily messages through QStash                                                                                              |
| `DAILY_START_AT`                                                                      | Ignores daily messages that were due before this time, only for the switch                                                 |
| `SCHEDULER`, `JOBS_SECRET`                                                            | `external` stops the built-in minute timer. Call `POST /jobs/daily` with the secret as a bearer token every minute instead |
| `LOG_PRIVATE`, `LOG_GUILDS`                                                           | Joined and left server logs                                                                                                |
| `LOG_VOTES`, `TOPGG_WEBHOOK_SECRET`, `TOPGG_AUTH`, `DSCBOT_AUTH`                      | Vote messages, see [votes](#votes)                                                                                         |
| `STRIPE_SECRET_KEY`                                                                   | `/sync` and the website                                                                                                    |
| `TOPGG_TOKEN`                                                                         | The server count on top.gg                                                                                                 |
| `CLOUDFLARE_*`                                                                        | Uploaded webhook avatars                                                                                                   |
| `SHARD_COUNT`, `SHARD_IDS`                                                            | Only to split the gateway, see [sharding](sharding.md)                                                                     |

## Votes

This replaces the `vote-logger` service. `LOG_VOTES` is the Discord webhook it posts to, called `WEBHOOK_URL` there.

- New top.gg webhooks are signed. Create one on the Webhooks page of the bot with the URL `https://<your domain>/votes/topgg` and put its secret (`whs_...`) into `TOPGG_WEBHOOK_SECRET`.
- Old top.gg webhooks still work with `TOPGG_AUTH`, and dsc.bot with `DSCBOT_AUTH`. Only use one kind of top.gg webhook at a time, because they have no shared vote id.

Each vote is posted once. New webhooks are recognised by the vote id. Old ones have no id, so a second vote of the same person within an hour is ignored. The answer is sent before the message is posted, so top.gg does not run into its 5 second limit and try again.

## Server count

`GET /api/stats` on the interactions service returns the live count, for example `{"serverCount":37500,"shardCount":38,"updatedAt":"2027-01-02T12:00:00.000Z"}`. It needs no key and can be called from a browser. The gateway reports every 30 seconds and the last count stays in Postgres while the bot restarts. It answers 503 only when nothing was reported yet or Postgres is down. It replaces japi.rest.

The website in this repo reads the same rows from Postgres.

## Website

```sh
docker compose -f compose.production.yml --profile website up -d --build website
```

It listens on `127.0.0.1:2123` and needs no secrets during the build. It reads these values when it runs:

| Variable                                              | Needed for                                                                 |
| ----------------------------------------------------- | -------------------------------------------------------------------------- |
| `DATABASE_URL`                                        | Premium, the status page and the server count                              |
| `WEBSITE_URL`                                         | The public address, `https://wouldyoubot.gg` when empty                    |
| `DISCORD_APPLICATION_ID`, `DISCORD_CLIENT_SECRET`     | The login. Add `<WEBSITE_URL>/login` as a redirect in the developer portal |
| `JWT_SECRET`                                          | Login cookies                                                              |
| `REDIS_URL`, `REDIS_TOKEN`                            | The server list of a logged in person, kept for a day in Upstash Redis     |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`          | Checkout, the billing portal and `<WEBSITE_URL>/api/webhook`               |
| `PREMIUM_MONTHLY_PRICE_ID`, `PREMIUM_YEARLY_PRICE_ID` | The two prices, called `NEXT_PUBLIC_PREMIUM_*` before                      |

Cookie choices are kept by a self-hosted [c15t](https://c15t.com) backend at `<WEBSITE_URL>/api/c15t`. The website creates its tables in the Postgres schema `c15t` when it starts, so the database user needs the right to create a schema. `packages/consent/src/constants/consent.ts` says which regions are asked first. The country comes from the Cloudflare header `cf-ipcountry`, and visitors without one are asked.

The Stripe webhook needs the events `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid` and `invoice.payment_failed`.

## Moving over from the old bot

The migration can be repeated. It writes the same rows again and never deletes from MongoDB.

1. Create the Postgres database and deploy without the gateway profile. Set `SCHEDULER=external`, so the new bot sends no daily messages yet.
2. Run the first copy while the old bot is still live. Set `MONGODB_URI` and `ENCRYPTION_KEY` (the old bot's key, it decrypts saved webhooks).

   ```sh
   docker compose -f compose.production.yml --profile migrate up -d --build migrate
   docker compose -f compose.production.yml exec migrate pnpm --silent migrate:mongo
   ```

   It prints what it filled, repaired and skipped, then compares the counts. It fails when they differ.
3. Deploy the website from this repo, see [website](#website). The old one writes purchases to MongoDB, so they do not reach the new bot. `/sync` can recover a single server.
4. Stop the old bot and the separate daily message service, so nothing is sent twice.
5. Run the copy again with the same command to pick up the last changes. It refuses to run once the new gateway has started, so that it cannot overwrite newer data.
6. Check the log of the interactions container. It says how many commands it registered, see [commands](#commands).
7. Remove `SCHEDULER=external`, set `DAILY_START_AT` to the time the old bot stopped (for example `2027-01-02T13:16:00Z`) and start the gateway. Without it the new bot sends the daily messages of the last 30 minutes again. The bot works from here, because the gateway also forwards interactions.
8. Set the Interactions Endpoint URL in the Discord developer portal to `https://<your domain>/interactions`. Commands then reach the service directly and keep working while the gateway restarts.

Messages sent by the old bot keep working. Old embeds stay embeds, and Components V2 cards stay cards when a button updates them.

### Commands

The interactions service compares its commands with the registered ones in the background every time it starts, and updates them on Discord only if something changed. A deploy is all a new or changed command needs. If Discord cannot be reached, the bot keeps running and logs "The commands could not be updated". `node dist/register.mjs` in the interactions container registers them by hand.

### Going back

Clear the Interactions Endpoint URL, stop the new services and start the old ones. MongoDB is untouched. Anything saved in Postgres after the switch is not copied back.
