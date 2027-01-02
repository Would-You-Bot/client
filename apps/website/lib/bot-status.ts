import "server-only";
import { GatewayShards, type StoredShard } from "@would-you/database";
import { Effect } from "effect";
import { FALLBACK_SERVER_COUNT, HIDDEN_FEATURED_SERVERS } from "@/constants/site";
import { STALE_SHARD_MS } from "@/constants/status";
import { runtime } from "@/lib/runtime";
import type { FeaturedServer } from "@/types/featured-server";
import type { ShardStatus } from "@/types/status";

const listShards = Effect.gen(function* () {
  return yield* (yield* GatewayShards).list;
});

const readShards = (): Promise<ReadonlyArray<StoredShard> | null> =>
  runtime.runPromise(listShards).catch((error: unknown) => {
    console.error("The shards could not be read", error);
    return null;
  });

const toStatus = ({ ping, shardId, status, updatedAt }: StoredShard): ShardStatus => {
  const stale = Date.now() - updatedAt.getTime() > STALE_SHARD_MS;
  if (stale) return { id: shardId, state: "offline", label: "Offline", ping };
  return { id: shardId, state: status === "Ready" ? "online" : "degraded", label: status, ping };
};

const toFeaturedServer = ({ icon, ...server }: StoredShard["featuredGuilds"][number]): FeaturedServer => ({
  id: server.id,
  name: server.name,
  features: server.features,
  memberCount: server.memberCount,
  iconUrl: icon === null ? undefined : `https://cdn.discordapp.com/icons/${server.id}/${icon}.webp`,
  vanityUrlCode: server.vanityUrlCode,
});

export const shardStatuses = async (): Promise<ReadonlyArray<ShardStatus> | null> =>
  (await readShards())?.map(toStatus) ?? null;

export const botReach = async () => {
  const shards = (await readShards()) ?? [];
  const serverCount = shards.reduce((total, { guildCount }) => total + guildCount, 0);
  return {
    serverCount: serverCount || FALLBACK_SERVER_COUNT,
    servers: shards
      .flatMap(({ featuredGuilds }) => featuredGuilds)
      .filter(({ name }) => !HIDDEN_FEATURED_SERVERS.has(name))
      .map(toFeaturedServer),
  };
};
