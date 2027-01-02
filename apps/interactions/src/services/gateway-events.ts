import type { ReceivedEvent } from "@webhook-sdk/core";
import { ChannelWebhooks, type DatabaseError, GatewayShards, Guilds } from "@would-you/database";
import {
  EntitlementChanged,
  type GatewayEvent,
  GuildJoined,
  GuildLeft,
  InteractionCreated,
  MemberJoined,
  ShardsReported,
} from "@would-you/events";
import { Clock, Context, Effect, FiberSet, Layer } from "effect";
import { Interactions } from "./interactions.ts";
import { ServerLogs } from "./server-logs.ts";
import { Welcomes } from "./welcomes.ts";

const DEFAULT_PREMIUM_DAYS = 30;

export class GatewayEvents extends Context.Service<
  GatewayEvents,
  {
    readonly handle: (event: ReceivedEvent<GatewayEvent>) => Effect.Effect<void, DatabaseError>;
  }
>()("@would-you/interactions/services/GatewayEvents") {
  static readonly layer = Layer.effect(
    GatewayEvents,
    Effect.gen(function* () {
      const interactions = yield* Interactions;
      const serverLogs = yield* ServerLogs;
      const welcomes = yield* Welcomes;
      const guilds = yield* Guilds;
      const shards = yield* GatewayShards;
      const channelWebhooks = yield* ChannelWebhooks;
      const inBackground = yield* FiberSet.makeRuntime<never>();

      const joined = Effect.fn("GatewayEvents.joined")(function* ({
        guild,
        shardGuildCount,
        shardId,
      }: typeof GuildJoined.data.Type) {
        yield* guilds.ensure(guild.id);
        yield* shards.setGuildCount(shardId, shardGuildCount);
        yield* serverLogs.post("joined", guild, yield* shards.guildCount);
      });

      const left = Effect.fn("GatewayEvents.left")(function* ({
        guild,
        shardGuildCount,
        shardId,
      }: typeof GuildLeft.data.Type) {
        yield* guilds.disableDaily(guild.id, null);
        yield* channelWebhooks.removeForGuild(guild.id);
        yield* shards.setGuildCount(shardId, shardGuildCount);
        yield* serverLogs.post("left", guild, yield* shards.guildCount);
      });

      const memberJoined = Effect.fn("GatewayEvents.memberJoined")(function* ({
        guild: server,
        user,
      }: typeof MemberJoined.data.Type) {
        const guild = yield* guilds.find(server.id);
        if (guild !== null) yield* welcomes.send(guild, server, user);
      });

      const entitlementChanged = Effect.fn("GatewayEvents.entitlementChanged")(function* ({
        change,
        entitlement,
      }: typeof EntitlementChanged.data.Type) {
        const guildId = entitlement.guild_id;
        if (guildId === undefined) return;
        if (change === "deleted") return yield* guilds.revokePremium(guildId);
        const now = yield* Clock.currentTimeMillis;
        yield* guilds.grantPremium(guildId, {
          userId: entitlement.user_id ?? null,
          expiresAt:
            entitlement.ends_at == null
              ? new Date(now + DEFAULT_PREMIUM_DAYS * 86_400_000)
              : new Date(entitlement.ends_at),
        });
      });

      return GatewayEvents.of({
        handle: (event) => {
          switch (event.type) {
            case InteractionCreated.type:
              return Effect.sync(() => {
                inBackground(interactions.answer(event.data.interaction));
              });
            case GuildJoined.type:
              return joined(event.data);
            case GuildLeft.type:
              return left(event.data);
            case MemberJoined.type:
              return memberJoined(event.data);
            case EntitlementChanged.type:
              return entitlementChanged(event.data);
            case ShardsReported.type:
              return shards.report(event.data.shardCount, event.data.shards);
          }
        },
      });
    }),
  );
}
