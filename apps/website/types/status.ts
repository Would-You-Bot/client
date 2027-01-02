import type { SHARD_STATES } from "@/constants/status";

export type ShardState = (typeof SHARD_STATES)[number];

export interface ShardStatus {
  readonly id: number;
  readonly state: ShardState;
  readonly label: string;
  readonly ping: number;
}
