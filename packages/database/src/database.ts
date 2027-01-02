import { PgClient } from "@effect/sql-pg";
import * as PgDrizzle from "drizzle-orm/effect-postgres";
import { Config, Context, Effect, Layer, type Redacted } from "effect";

const makeDatabase = PgDrizzle.makeWithDefaults();

export class Database extends Context.Service<Database, Effect.Success<typeof makeDatabase>>()(
  "@would-you/database/Database",
) {
  static readonly layer = Layer.effect(Database, makeDatabase);
}

export const databaseLayer = (url: Redacted.Redacted<string>, maxConnections = 10) =>
  Database.layer.pipe(
    Layer.provideMerge(PgClient.layer({ url, maxConnections, applicationName: "would-you" })),
  );

export const DatabaseLive = Layer.unwrap(
  Effect.gen(function* () {
    const url = yield* Config.Redacted("DATABASE_URL");
    const maxConnections = yield* Config.Int("DATABASE_MAX_CONNECTIONS").pipe(Config.withDefault(10));
    return databaseLayer(url, maxConnections);
  }),
);
