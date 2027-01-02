import type { ShardReport } from "@would-you/domain";
import { asc, eq, gte, sql, sum } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { gatewayShards } from "../schema/index.ts";
import { excluded } from "../utils/excluded.ts";
import { operation } from "../utils/query.ts";

export interface StoredShard extends ShardReport {
  readonly updatedAt: Date;
}

export class GatewayShards extends Context.Service<
  GatewayShards,
  {
    readonly report: (
      shardCount: number,
      shards: ReadonlyArray<ShardReport>,
    ) => Effect.Effect<void, DatabaseError>;
    readonly setGuildCount: (shardId: number, guildCount: number) => Effect.Effect<void, DatabaseError>;
    readonly list: Effect.Effect<ReadonlyArray<StoredShard>, DatabaseError>;
    readonly guildCount: Effect.Effect<number, DatabaseError>;
  }
>()("@would-you/database/repositories/GatewayShards") {
  static readonly layer = Layer.effect(
    GatewayShards,
    Effect.gen(function* () {
      const db = yield* Database;

      const save = (shards: ReadonlyArray<ShardReport>) =>
        shards.length === 0
          ? Effect.void
          : db
              .insert(gatewayShards)
              .values([...shards])
              .onConflictDoUpdate({
                target: gatewayShards.shardId,
                set: {
                  status: excluded(gatewayShards.status),
                  ping: excluded(gatewayShards.ping),
                  guildCount: excluded(gatewayShards.guildCount),
                  memberCount: excluded(gatewayShards.memberCount),
                  featuredGuilds: excluded(gatewayShards.featuredGuilds),
                  updatedAt: sql`now()`,
                },
              });

      return GatewayShards.of({
        report: (shardCount, shards) =>
          db
            .delete(gatewayShards)
            .where(gte(gatewayShards.shardId, shardCount))
            .pipe(Effect.andThen(save(shards)), Effect.asVoid, operation("GatewayShards.report")),
        setGuildCount: (shardId, guildCount) =>
          db
            .update(gatewayShards)
            .set({ guildCount })
            .where(eq(gatewayShards.shardId, shardId))
            .pipe(Effect.asVoid, operation("GatewayShards.setGuildCount")),
        list: db
          .select({
            shardId: gatewayShards.shardId,
            status: gatewayShards.status,
            ping: gatewayShards.ping,
            guildCount: gatewayShards.guildCount,
            memberCount: gatewayShards.memberCount,
            featuredGuilds: gatewayShards.featuredGuilds,
            updatedAt: gatewayShards.updatedAt,
          })
          .from(gatewayShards)
          .orderBy(asc(gatewayShards.shardId))
          .pipe(operation("GatewayShards.list")),
        guildCount: db
          .select({ count: sum(gatewayShards.guildCount).mapWith(Number) })
          .from(gatewayShards)
          .pipe(
            Effect.map(([row]) => row?.count ?? 0),
            operation("GatewayShards.guildCount"),
          ),
      });
    }),
  );
}
