import { REST } from "@discordjs/rest";
import { WebSocketManager, WebSocketShardEvents, WebSocketShardStatus } from "@discordjs/ws";
import {
  EntitlementChanged,
  GuildJoined,
  GuildLeft,
  InteractionCreated,
  MemberJoined,
  ShardsReported,
} from "@would-you/events";
import {
  ActivityType,
  GatewayDispatchEvents,
  type GatewayDispatchPayload,
  GatewayOpcodes,
  type GatewayPresenceUpdateData,
  PresenceUpdateStatus,
} from "discord-api-types/v10";
import { Context, Effect, FiberSet, Layer, Random, Redacted, Schedule, Schema } from "effect";
import { GatewayConfig } from "../config/gateway-config.ts";
import { ACTIVITIES, INTENTS } from "../constants/gateway.ts";
import { GuildTracker } from "../utils/guild-tracker.ts";
import { Forwarder } from "./forwarder.ts";

export class GatewayError extends Schema.TaggedError<GatewayError>()("GatewayError", {
  operation: Schema.String,
  cause: Schema.Defect(),
}) {}

const randomPresence = Random.choice(ACTIVITIES).pipe(
  Effect.map(
    (name): GatewayPresenceUpdateData => ({
      activities: [{ name, type: ActivityType.Playing }],
      status: PresenceUpdateStatus.DoNotDisturb,
      since: null,
      afk: false,
    }),
  ),
);

export class Shards extends Context.Service<
  Shards,
  {
    readonly ready: Effect.Effect<boolean>;
  }
>()("@would-you/gateway/services/Shards") {
  static readonly layer = Layer.effect(
    Shards,
    Effect.gen(function* () {
      const config = yield* GatewayConfig;
      const { forward } = yield* Forwarder;
      const run = yield* FiberSet.makeRuntime<never>();
      const trackers = new Map<number, GuildTracker>();
      const pings = new Map<number, number>();

      const attempt = <A>(operation: string, evaluate: () => A | PromiseLike<A>) =>
        Effect.tryPromise({
          try: async () => evaluate(),
          catch: (cause) => new GatewayError({ operation, cause }),
        });

      const token = Redacted.value(config.token);
      const manager = new WebSocketManager({
        token,
        intents: INTENTS,
        rest: new REST({ api: config.discordApiUrl, version: "10" }).setToken(token),
        shardCount: config.shardCount,
        shardIds: config.shardIds === null ? null : [...config.shardIds],
        initialPresence: yield* randomPresence,
      });

      const trackerOf = (shardId: number) => {
        const tracker = trackers.get(shardId) ?? new GuildTracker();
        trackers.set(shardId, tracker);
        return tracker;
      };

      const handle = (payload: GatewayDispatchPayload, shardId: number): Effect.Effect<void> => {
        const tracker = trackerOf(shardId);
        switch (payload.t) {
          case GatewayDispatchEvents.InteractionCreate:
            return forward(InteractionCreated, payload.d.id, { interaction: payload.d });
          case GatewayDispatchEvents.Ready:
            tracker.ready(payload.d.guilds.map(({ id }) => id));
            return Effect.logInfo(`Shard ${shardId} is ready with ${payload.d.guilds.length} servers`);
          case GatewayDispatchEvents.GuildCreate: {
            const guild = tracker.create(payload.d);
            return guild === null
              ? Effect.void
              : forward(GuildJoined, `join_${guild.id}_${payload.d.joined_at}`, {
                  guild,
                  shardId,
                  shardGuildCount: tracker.size,
                });
          }
          case GatewayDispatchEvents.GuildUpdate:
            tracker.update(payload.d);
            return Effect.void;
          case GatewayDispatchEvents.GuildDelete: {
            const guild = tracker.delete(payload.d);
            return guild === null
              ? Effect.void
              : forward(GuildLeft, `leave_${guild.id}_${crypto.randomUUID()}`, {
                  guild,
                  shardId,
                  shardGuildCount: tracker.size,
                });
          }
          case GatewayDispatchEvents.GuildMemberAdd: {
            const guild = tracker.changeMembers(payload.d.guild_id, 1);
            return guild === null || payload.d.user.bot
              ? Effect.void
              : forward(MemberJoined, `member_${guild.id}_${payload.d.user.id}_${payload.d.joined_at}`, {
                  guild,
                  user: payload.d.user,
                });
          }
          case GatewayDispatchEvents.GuildMemberRemove:
            tracker.changeMembers(payload.d.guild_id, -1);
            return Effect.void;
          case GatewayDispatchEvents.EntitlementCreate:
            return forward(EntitlementChanged, `created_${payload.d.id}`, {
              change: "created",
              entitlement: payload.d,
            });
          case GatewayDispatchEvents.EntitlementUpdate:
            return forward(EntitlementChanged, `updated_${payload.d.id}_${payload.d.ends_at}`, {
              change: "updated",
              entitlement: payload.d,
            });
          case GatewayDispatchEvents.EntitlementDelete:
            return forward(EntitlementChanged, `deleted_${payload.d.id}`, {
              change: "deleted",
              entitlement: payload.d,
            });
          default:
            return Effect.void;
        }
      };

      manager.on(WebSocketShardEvents.Dispatch, (payload, shardId) => {
        run(handle(payload, shardId));
      });
      manager.on(WebSocketShardEvents.HeartbeatComplete, ({ latency }, shardId) => {
        pings.set(shardId, latency);
      });
      manager.on(WebSocketShardEvents.Error, (error, shardId) => {
        run(Effect.logError(`Shard ${shardId} reported an error`, error));
      });
      manager.on(WebSocketShardEvents.SocketError, (error, shardId) => {
        run(Effect.logWarning(`Shard ${shardId} lost its socket`, error));
      });
      manager.on(WebSocketShardEvents.Closed, (code, shardId) => {
        run(Effect.logWarning(`Shard ${shardId} closed with code ${code}`));
      });

      const statuses = attempt("status", () => manager.fetchStatus());

      const report = Effect.gen(function* () {
        const current = yield* statuses;
        const shardCount = yield* attempt("shardCount", () => manager.getShardCount());
        yield* forward(ShardsReported, `shards_${crypto.randomUUID()}`, {
          shardCount,
          shards: [...current].map(([shardId, status]) => {
            const tracker = trackerOf(shardId);
            return {
              shardId,
              status: WebSocketShardStatus[status],
              ping: Math.round(pings.get(shardId) ?? -1),
              guildCount: tracker.size,
              memberCount: tracker.memberCount,
              featuredGuilds: tracker.featured.map(({ ownerId: _, ...guild }) => guild),
            };
          }),
        });
      }).pipe(Effect.catch((error) => Effect.logError("Shard status could not be read", error)));

      const rotatePresence = Effect.gen(function* () {
        const shardIds = yield* attempt("shardIds", () => manager.getShardIds());
        yield* Effect.forEach(
          shardIds,
          (shardId) =>
            randomPresence.pipe(
              Effect.flatMap((d) =>
                attempt("presence", () => manager.send(shardId, { op: GatewayOpcodes.PresenceUpdate, d })),
              ),
            ),
          { discard: true },
        );
      }).pipe(Effect.catch((error) => Effect.logWarning("The activity could not be changed", error)));

      yield* Effect.acquireRelease(
        attempt("connect", () => manager.connect()),
        () => attempt("destroy", () => manager.destroy()).pipe(Effect.ignore),
      );
      yield* report.pipe(Effect.repeat(Schedule.spaced("30 seconds")), Effect.forkScoped);
      yield* rotatePresence.pipe(
        Effect.delay("1 hour"),
        Effect.repeat(Schedule.spaced("1 hour")),
        Effect.forkScoped,
      );

      return Shards.of({
        ready: statuses.pipe(
          Effect.map(
            (current) => current.size > 0 && current.every((status) => status === WebSocketShardStatus.Ready),
          ),
          Effect.orElseSucceed(() => false),
        ),
      });
    }),
  );
}
