import { Config, Option } from "effect";

const shardIds = Config.String("SHARD_IDS").pipe(
  Config.map((value) => value.split(",").map(Number)),
  Config.option,
  Config.map(Option.getOrNull),
);

export const GatewayConfig = Config.all({
  token: Config.Redacted("DISCORD_TOKEN"),
  forwardSecret: Config.Redacted("GATEWAY_FORWARD_SECRET"),
  interactionsUrl: Config.String("INTERACTIONS_URL").pipe(Config.withDefault("http://127.0.0.1:3000")),
  discordApiUrl: Config.String("DISCORD_API_URL").pipe(Config.withDefault("https://discord.com/api")),
  port: Config.Port("GATEWAY_PORT").pipe(Config.withDefault(3001)),
  shardCount: Config.Int("SHARD_COUNT").pipe(Config.option, Config.map(Option.getOrNull)),
  shardIds,
});
