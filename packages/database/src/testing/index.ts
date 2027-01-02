import { Config, Effect, Layer, Redacted } from "effect";
import { SqlClient } from "effect/sql";
import { databaseLayer } from "../database.ts";
import { MigrationsLive } from "../migrations.ts";

const DEFAULT_URL = "postgres://would_you:would_you@127.0.0.1:55432/would_you";

export const TestDatabase = Layer.unwrap(
  Effect.gen(function* () {
    const base = yield* Config.String("TEST_DATABASE_URL").pipe(Config.withDefault(DEFAULT_URL));
    const name = `test_${crypto.randomUUID().replaceAll("-", "")}`;
    const url = new URL(base);
    url.pathname = `/${name}`;
    const admin = databaseLayer(Redacted.make(base), 1);

    const database = Layer.effectDiscard(
      Effect.acquireRelease(
        Effect.gen(function* () {
          const sql = yield* SqlClient.SqlClient;
          yield* sql`CREATE DATABASE ${sql(name)}`;
        }).pipe(Effect.provide(admin)),
        () =>
          Effect.gen(function* () {
            const sql = yield* SqlClient.SqlClient;
            yield* sql`DROP DATABASE ${sql(name)} WITH (FORCE)`;
          }).pipe(Effect.provide(admin), Effect.orDie),
      ),
    );

    return MigrationsLive.pipe(
      Layer.provideMerge(databaseLayer(Redacted.make(url.toString()), 4)),
      Layer.provide(database),
    );
  }),
);
