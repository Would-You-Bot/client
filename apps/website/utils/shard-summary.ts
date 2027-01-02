import type { ShardStatus } from "@/types/status";

export const pingLabel = (ping: number): string => (ping < 0 ? "Unknown" : `${ping}ms`);

export const shardTable = (shards: ReadonlyArray<ShardStatus>): string =>
  [
    "| Shard | Status | Ping |",
    "| --- | --- | --- |",
    ...shards.map(({ id, label, ping }) => `| ${id} | ${label} | ${pingLabel(ping)} |`),
  ].join("\n");
