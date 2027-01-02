import type { ReceivedEvent } from "@webhook-sdk/core";
import type { BillingError } from "@would-you/billing";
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
import { Context, Effect, FiberSet, Layer } from "effect";
import { DiscordPremium } from "./discord-premium.ts";
import { Interactions } from "./interactions.ts";
import { ServerLogs } from "./server-logs.ts";
import { Welcomes } from "./welcomes.ts";

export class GatewayEvents extends Context.Service<
  GatewayEvents,
  {
    readonly handle: (
      event: ReceivedEvent<GatewayEvent>,
    ) => Effect.Effect<void, BillingError | DatabaseError>;
  }
>()("@would-you/interactions/services/GatewayEvents") {
  static readonly layer = Layer.effect(
    GatewayEvents,
    Effect.gen(function* () {
      const interactions = yield* Interactions;
      const discordPremium = yield* DiscordPremium;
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
              return discordPremium.change(event.data);
            case ShardsReported.type:
              return shards.report(event.data.shardCount, event.data.shards);
          }
        },
      });
    }),
  );
}
