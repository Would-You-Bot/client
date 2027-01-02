import { Config, Context, Effect, Layer, type Option, type Redacted } from "effect";

export class MigrationConfig extends Context.Service<
  MigrationConfig,
  {
    readonly mongoUrl: Redacted.Redacted<string>;
    readonly mongoDatabase: Option.Option<string>;
    readonly encryptionKey: Option.Option<Redacted.Redacted<string>>;
    readonly since: Option.Option<Date>;
    readonly overwriteLive: boolean;
  }
>()("@would-you/migrate/config/MigrationConfig") {
  static readonly layer = Layer.effect(
    MigrationConfig,
    Effect.gen(function* () {
      return MigrationConfig.of({
        mongoUrl: yield* Config.Redacted("MONGODB_URI"),
        mongoDatabase: yield* Config.option(Config.String("MONGODB_DATABASE")),
        encryptionKey: yield* Config.option(Config.Redacted("ENCRYPTION_KEY")),
        since: yield* Config.option(Config.Date("MIGRATE_SINCE")),
        overwriteLive: yield* Config.Boolean("MIGRATE_OVERWRITE_LIVE").pipe(Config.withDefault(false)),
      });
    }),
  );
}
