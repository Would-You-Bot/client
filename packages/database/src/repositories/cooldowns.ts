import { eq, lte, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { cooldowns } from "../schema/index.ts";
import { excluded } from "../utils/excluded.ts";
import { operation } from "../utils/query.ts";

export class Cooldowns extends Context.Service<
  Cooldowns,
  {
    readonly start: (key: string, durationMs: number) => Effect.Effect<Date | null, DatabaseError>;
    readonly removeExpired: Effect.Effect<void, DatabaseError>;
  }
>()("@would-you/database/repositories/Cooldowns") {
  static readonly layer = Layer.effect(
    Cooldowns,
    Effect.gen(function* () {
      const db = yield* Database;
      const expired = lte(cooldowns.expiresAt, sql`now()`);

      return Cooldowns.of({
        start: Effect.fnUntraced(function* (key: string, durationMs: number) {
          const started = yield* db
            .insert(cooldowns)
            .values({
              key,
              expiresAt: sql`now() + ${durationMs}::double precision * interval '1 millisecond'`,
            })
            .onConflictDoUpdate({
              target: cooldowns.key,
              set: { expiresAt: excluded(cooldowns.expiresAt) },
              setWhere: expired,
            })
            .returning({ key: cooldowns.key });
          if (started.length > 0) return null;
          const [running] = yield* db.select().from(cooldowns).where(eq(cooldowns.key, key));
          return running?.expiresAt ?? null;
        }, operation("Cooldowns.start")),
        removeExpired: db
          .delete(cooldowns)
          .where(expired)
          .pipe(Effect.asVoid, operation("Cooldowns.removeExpired")),
      });
    }),
  );
}
