const DISCORD_EPOCH = 1_420_070_400_000;

const timestampOf = (id: string): bigint => BigInt(id) >> 22n;

export const createdAt = (id: string): number => Number(timestampOf(id)) + DISCORD_EPOCH;

export const shardOf = (guildId: string, shardCount: number): number =>
  shardCount === 0 ? 0 : Number(timestampOf(guildId) % BigInt(shardCount));
