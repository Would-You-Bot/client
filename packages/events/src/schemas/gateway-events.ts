import { defineEvent } from "@webhook-sdk/core";
import type { APIEntitlement, APIInteraction, APIUser } from "discord-api-types/v10";
import { Predicate, Schema } from "effect";

const interaction = Schema.declare<APIInteraction>(
  (value): value is APIInteraction =>
    Predicate.hasProperty(value, "id") &&
    Predicate.isString(value.id) &&
    Predicate.hasProperty(value, "token") &&
    Predicate.isString(value.token) &&
    Predicate.hasProperty(value, "type") &&
    Predicate.isNumber(value.type),
);
const entitlement = Schema.declare<APIEntitlement>(
  (value): value is APIEntitlement =>
    Predicate.hasProperty(value, "id") &&
    Predicate.isString(value.id) &&
    Predicate.hasProperty(value, "sku_id"),
);
const user = Schema.declare<APIUser>(
  (value): value is APIUser =>
    Predicate.hasProperty(value, "id") &&
    Predicate.isString(value.id) &&
    Predicate.hasProperty(value, "username"),
);

export const GuildSummary = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  icon: Schema.NullOr(Schema.String),
  ownerId: Schema.String,
  memberCount: Schema.Int,
  features: Schema.Array(Schema.String),
  vanityUrlCode: Schema.NullOr(Schema.String),
});
export type GuildSummary = typeof GuildSummary.Type;

const GuildChange = Schema.Struct({
  guild: GuildSummary,
  shardId: Schema.Int,
  shardGuildCount: Schema.Int,
});

const Shard = Schema.Struct({
  shardId: Schema.Int,
  status: Schema.String,
  ping: Schema.Int,
  guildCount: Schema.Int,
  memberCount: Schema.Int,
  featuredGuilds: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      name: Schema.String,
      features: Schema.Array(Schema.String),
      memberCount: Schema.Int,
      icon: Schema.NullOr(Schema.String),
      vanityUrlCode: Schema.NullOr(Schema.String),
    }),
  ),
});

export const InteractionCreated = defineEvent("interaction.created", Schema.Struct({ interaction }));
export const GuildJoined = defineEvent("guild.joined", GuildChange);
export const GuildLeft = defineEvent("guild.left", GuildChange);
export const MemberJoined = defineEvent("member.joined", Schema.Struct({ guild: GuildSummary, user }));
export const EntitlementChanged = defineEvent(
  "entitlement.changed",
  Schema.Struct({ change: Schema.Literals(["created", "updated", "deleted"]), entitlement }),
);
export const ShardsReported = defineEvent(
  "shards.reported",
  Schema.Struct({ shardCount: Schema.Int, shards: Schema.Array(Shard) }),
);

export const gatewayEvents = [
  InteractionCreated,
  GuildJoined,
  GuildLeft,
  MemberJoined,
  EntitlementChanged,
  ShardsReported,
] as const;
export type GatewayEvent = (typeof gatewayEvents)[number];
