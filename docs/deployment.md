# Deployment

`deploy/docker-compose.yml` runs the gateway, the interactions service and [davfsa/nirn-proxy](https://github.com/davfsa/nirn-proxy), a maintained fork of the archived `germanoeich/nirn-proxy`. Every Discord API call goes through the proxy.

```sh
docker compose -f deploy/docker-compose.yml up -d --build
```

The interactions service listens on `127.0.0.1:3000`. Put your HTTPS proxy in front of it and expose these paths:

| Path                                   | Caller                        |
| -------------------------------------- | ----------------------------- |
| `/interactions`                        | Discord                       |
| `/daily/deliveries`, `/daily/messages` | QStash and the service itself |
| `/api/status`                          | The website                   |
| `/votes/topgg`, `/votes/dscbot`        | top.gg and dsc.bot            |

Keep `/gateway/events` private. Requests to it must be signed, but nothing outside needs it.

## Settings

| Variable                                                                              | Needed for                                                                                                                 |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN`, `DISCORD_APPLICATION_ID`, `DISCORD_PUBLIC_KEY`                       | The bot                                                                                                                    |
| `GATEWAY_FORWARD_SECRET`                                                              | Signing events between the two services                                                                                    |
| `DATABASE_URL`                                                                        | Postgres. On PlanetScale use the direct connection (port 5432), because migrations take a session lock                     |
| `PUBLIC_URL`, `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY` | Daily messages through QStash                                                                                              |
| `SCHEDULER`, `JOBS_SECRET`                                                            | `external` stops the built-in minute timer. Call `POST /jobs/daily` with the secret as a bearer token every minute instead |
| `LOG_PRIVATE`, `LOG_GUILDS`                                                           | Joined and left server logs                                                                                                |
| `LOG_VOTES`, `TOPGG_WEBHOOK_SECRET`, `TOPGG_AUTH`, `DSCBOT_AUTH`                      | Vote messages, see [votes](#votes)                                                                                         |
| `AUTH`                                                                                | The status endpoint for the website                                                                                        |
| `STRIPE_SECRET_KEY`                                                                   | `/sync`                                                                                                                    |
| `TOPGG_TOKEN`, `REDIS_URL`, `REDIS_TOKEN`                                             | Server counts on top.gg and the website                                                                                    |
| `CLOUDFLARE_*`                                                                        | Uploaded webhook avatars                                                                                                   |
| `SHARD_COUNT`, `SHARD_IDS`                                                            | Only to split the gateway, see [sharding](sharding.md)                                                                     |

## Votes

This replaces the `vote-logger` service. `LOG_VOTES` is the Discord webhook it posts to, called `WEBHOOK_URL` there.

- New top.gg webhooks are signed. Create one on the Webhooks page of the bot with the URL `https://<your domain>/votes/topgg` and put its secret (`whs_...`) into `TOPGG_WEBHOOK_SECRET`.
- Old top.gg webhooks still work with `TOPGG_AUTH`, and dsc.bot with `DSCBOT_AUTH`. Only use one kind of top.gg webhook at a time, because they have no shared vote id.

Each vote is posted once. New webhooks are recognised by the vote id. Old ones have no id, so a second vote of the same person within an hour is ignored. The answer is sent before the message is posted, so top.gg does not run into its 5 second limit and try again.

## Moving over from the old bot

The migration can be repeated. It writes the same rows again and never deletes from MongoDB.

1. Create the Postgres database and deploy only the interactions service, without the gateway.
2. Run the first copy while the old bot is still live. Set `MONGODB_URI` and `ENCRYPTION_KEY` (the old bot's key, it decrypts saved webhooks).

   ```sh
   docker compose -f deploy/docker-compose.yml run --rm --build migrate
   ```

   It prints what it filled, repaired and skipped, then compares the counts. It fails when they differ.
3. Update the website. Its Stripe webhook (`app/api/webhook/route.ts`) and `app/api/subs/route.ts` still use MongoDB. Until they use Postgres, new purchases do not reach the new bot. `/sync` can recover a single server.
4. Stop the old bot and the separate daily message service, so nothing is sent twice.
5. Run the copy again with the same command to pick up the last changes. It refuses to run once the new gateway has started, so that it cannot overwrite newer data.
6. Run `pnpm commands:register` with the production token.
7. Start the gateway. The bot works from here, because the gateway also forwards interactions.
8. Set the Interactions Endpoint URL in the Discord developer portal to `https://<your domain>/interactions`. Commands then reach the service directly and keep working while the gateway restarts.

Messages sent by the old bot keep working. Old embeds stay embeds, and Components V2 cards stay cards when a button updates them.

### Going back

Clear the Interactions Endpoint URL, stop the new services and start the old ones. MongoDB is untouched. Anything saved in Postgres after the switch is not copied back.
