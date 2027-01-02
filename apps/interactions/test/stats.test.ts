import { assert, it } from "@effect/vitest";
import { GatewayShards, RepositoriesLive } from "@would-you/database";
import { TestDatabase } from "@would-you/database/testing";
import { Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import { StatsRoutes } from "../src/routes/stats.ts";

const Services = RepositoriesLive.pipe(Layer.provideMerge(TestDatabase));

const readStats = Effect.acquireRelease(
  Effect.gen(function* () {
    const shards = yield* GatewayShards;
    return HttpRouter.toWebHandler(StatsRoutes.pipe(Layer.provide(Layer.succeed(GatewayShards, shards))));
  }),
  ({ dispose }) => Effect.promise(dispose),
).pipe(
  Effect.flatMap(({ handler }) => Effect.promise(() => handler(new Request("http://localhost/api/stats")))),
);

it.live("returns the server count of all shards to anyone", () =>
  Effect.gen(function* () {
    assert.strictEqual((yield* readStats).status, 503);

    const shard = { status: "Ready", ping: 20, memberCount: 10, featuredGuilds: [] };
    yield* (yield* GatewayShards).report(2, [
      { ...shard, shardId: 0, guildCount: 20_000 },
      { ...shard, shardId: 1, guildCount: 17_500 },
    ]);
    const response = yield* readStats;
    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.headers.get("access-control-allow-origin"), "*");
    const body = yield* Effect.promise(() => response.json());
    assert.include(body, { serverCount: 37_500, shardCount: 2 });
  }).pipe(Effect.scoped, Effect.provide(Services)),
);
