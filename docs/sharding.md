# Sharding and memory

One gateway process holds all shards. Shards are only websocket connections, so starting the whole bot once per shard wastes memory. Everything that does not need a connection runs once, in the interactions service.

## Measured

A fake Discord sent 37,000 servers over 19 shards (about the size of the live bot), then a steady stream of events. Both ran the Linux image.

| Setup                                           | Memory                       |
| ----------------------------------------------- | ---------------------------- |
| One process, heap limited (what the image does) | 113 MB                       |
| One process, default Node settings              | 140 to 230 MB, still growing |
| One process per shard                           | 1,040 MB                     |

| Interactions service                         | Memory |
| -------------------------------------------- | ------ |
| Idle                                         | 74 MB  |
| About 740 commands per second, no pictures   | 111 MB |
| About 40 Higher or Lower pictures per second | 228 MB |

These are measurements on one machine with generated servers. Real servers differ in size.

## Why it stays small

- The gateway keeps a name, icon, owner, member count and features per server. It keeps no members, channels, roles or messages.
- It asks Discord for two kinds of events only: servers and members.
- The Node heap is limited in the `Dockerfile` through `NODE_OPTIONS`. Raise the limit when the bot grows well past 37,000 servers.

## When to split the gateway

Discord allows 2,500 servers per shard and picks the shard count itself when `SHARD_COUNT` is empty. Split the gateway when one process no longer keeps up with the events, not for memory. Run it twice with the same `SHARD_COUNT` and different `SHARD_IDS`, for example `0,1,2` and `3,4,5`.

Large bots do the same. [PluralKit](https://github.com/PluralKit/PluralKit) runs many shards per process, and [Gelbpunkt's gateway-proxy](https://github.com/Gelbpunkt/gateway-proxy) keeps all shards in one process with caches that can be turned off.

Sources: [Discord gateway documentation](https://docs.discord.com/developers/events/gateway), [@discordjs/ws](https://discord.js.org/docs/packages/ws/main).
