import { Config, Context, Effect, Layer, type Redacted } from "effect";

export class DiscordConfig extends Context.Service<
  DiscordConfig,
  { readonly token: Redacted.Redacted<string>; readonly apiUrl: string }
>()("@would-you/migrate/config/DiscordConfig") {
  static readonly layer = Layer.effect(
    DiscordConfig,
    Effect.gen(function* () {
      return DiscordConfig.of({
        token: yield* Config.Redacted("DISCORD_TOKEN"),
        apiUrl: yield* Config.String("DISCORD_API_URL").pipe(Config.withDefault("https://discord.com/api")),
      });
    }),
  );
}
