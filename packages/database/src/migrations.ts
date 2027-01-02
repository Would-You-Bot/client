import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/effect-postgres/migrator";
import { Effect, Layer } from "effect";
import { MIGRATION_LOCK_ID, MIGRATIONS_DIRECTORY } from "./constants/migrations.ts";
import { Database } from "./database.ts";

export const runMigrations = Effect.gen(function* () {
  const db = yield* Database;
  yield* db.transaction((tx) =>
    tx
      .execute(sql`SELECT pg_advisory_xact_lock(${MIGRATION_LOCK_ID})`)
      .pipe(Effect.andThen(migrate(db, { migrationsFolder: MIGRATIONS_DIRECTORY }))),
  );
}).pipe(Effect.withSpan("runMigrations"));

export const MigrationsLive = Layer.effectDiscard(runMigrations);
