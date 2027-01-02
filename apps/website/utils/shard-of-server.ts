const SNOWFLAKE = /^\d{17,20}$/;

export const shardOfServer = (serverId: string, shardCount: number): number | null =>
  SNOWFLAKE.test(serverId) && shardCount > 0
    ? Number((BigInt(serverId) >> BigInt(22)) % BigInt(shardCount))
    : null;
