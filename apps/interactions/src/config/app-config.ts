import { Config, Context, Effect, Layer, Option } from "effect";

const optional = <A>(config: Config.Config<A>) => config.pipe(Config.option, Config.map(Option.getOrNull));

const url = (name: string, fallback: string) =>
  Config.String(name).pipe(
    Config.withDefault(fallback),
    Config.map((value) => value.replace(/\/+$/, "")),
  );

const settings = Config.all({
  port: Config.Port("PORT").pipe(Config.withDefault(3000)),
  applicationId: Config.String("DISCORD_APPLICATION_ID"),
  publicKey: Config.String("DISCORD_PUBLIC_KEY"),
  token: Config.Redacted("DISCORD_TOKEN"),
  discordApiUrl: url("DISCORD_API_URL", "https://discord.com/api"),
  forwardSecret: Config.Redacted("GATEWAY_FORWARD_SECRET"),
  publicUrl: url("PUBLIC_URL", "http://127.0.0.1:3000"),
  scheduler: Config.Literals(["internal", "external"], "SCHEDULER").pipe(Config.withDefault("internal")),
  jobsSecret: optional(Config.Redacted("JOBS_SECRET")),
  statusSecret: optional(Config.Redacted("AUTH")),
  privateLogWebhook: optional(Config.Redacted("LOG_PRIVATE")),
  guildLogWebhook: optional(Config.Redacted("LOG_GUILDS")),
  voteLogWebhook: optional(Config.Redacted("LOG_VOTES")),
  topggAuth: optional(Config.Redacted("TOPGG_AUTH")),
  topggWebhookSecret: optional(Config.Redacted("TOPGG_WEBHOOK_SECRET")),
  dscbotAuth: optional(Config.Redacted("DSCBOT_AUTH")),
  topggToken: optional(Config.Redacted("TOPGG_TOKEN")),
  stripeKey: optional(Config.Redacted("STRIPE_SECRET_KEY")),
  redis: optional(Config.all({ url: Config.String("REDIS_URL"), token: Config.Redacted("REDIS_TOKEN") })),
  r2: optional(
    Config.all({
      accountId: Config.String("CLOUDFLARE_ACCOUNT_ID"),
      accessKeyId: Config.Redacted("CLOUDFLARE_ACCESS_KEY_ID"),
      secretAccessKey: Config.Redacted("CLOUDFLARE_SECRET_ACCESS_KEY"),
    }),
  ),
  qstash: optional(
    Config.all({
      token: Config.Redacted("QSTASH_TOKEN"),
      currentSigningKey: Config.Redacted("QSTASH_CURRENT_SIGNING_KEY"),
      nextSigningKey: Config.Redacted("QSTASH_NEXT_SIGNING_KEY"),
    }),
  ),
  qstashUrl: url("QSTASH_URL", "https://qstash.upstash.io"),
});

export type AppSettings = Config.Success<typeof settings>;

export class AppConfig extends Context.Service<AppConfig, AppSettings>()(
  "@would-you/interactions/config/AppConfig",
) {
  static readonly layer = Layer.effect(AppConfig, Effect.map(settings, AppConfig.of));
}
