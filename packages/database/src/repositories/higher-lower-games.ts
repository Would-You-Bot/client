import type { HigherLowerGame } from "@would-you/domain";
import { and, eq, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { higherLowerGames } from "../schema/index.ts";
import { firstOrNull, operation } from "../utils/query.ts";

const openRound = (id: string, fromScore: number) =>
  and(
    eq(higherLowerGames.id, id),
    eq(higherLowerGames.score, fromScore),
    eq(higherLowerGames.finished, false),
  );

const changed = (rows: ReadonlyArray<unknown>) => rows.length > 0;

export class HigherLowerGames extends Context.Service<
  HigherLowerGames,
  {
    readonly create: (game: HigherLowerGame) => Effect.Effect<void, DatabaseError>;
    readonly find: (id: string) => Effect.Effect<HigherLowerGame | null, DatabaseError>;
    readonly advance: (
      id: string,
      fromScore: number,
      nextItemId: string,
    ) => Effect.Effect<boolean, DatabaseError>;
    readonly finish: (id: string, fromScore: number) => Effect.Effect<boolean, DatabaseError>;
  }
>()("@would-you/database/repositories/HigherLowerGames") {
  static readonly layer = Layer.effect(
    HigherLowerGames,
    Effect.gen(function* () {
      const db = yield* Database;

      return HigherLowerGames.of({
        create: ({ previousItemIds, ...game }) =>
          db
            .insert(higherLowerGames)
            .values({ ...game, previousItemIds: [...previousItemIds] })
            .pipe(Effect.asVoid, operation("HigherLowerGames.create")),
        find: (id) =>
          db
            .select({
              id: higherLowerGames.id,
              creatorId: higherLowerGames.creatorId,
              guildId: higherLowerGames.guildId,
              score: higherLowerGames.score,
              currentItemId: higherLowerGames.currentItemId,
              previousItemIds: higherLowerGames.previousItemIds,
              finished: higherLowerGames.finished,
            })
            .from(higherLowerGames)
            .where(eq(higherLowerGames.id, id))
            .pipe(Effect.map(firstOrNull), operation("HigherLowerGames.find")),
        advance: (id, fromScore, nextItemId) =>
          db
            .update(higherLowerGames)
            .set({
              score: sql`${higherLowerGames.score} + 1`,
              previousItemIds: sql`array_append(${higherLowerGames.previousItemIds}, ${higherLowerGames.currentItemId})`,
              currentItemId: nextItemId,
            })
            .where(openRound(id, fromScore))
            .returning({ id: higherLowerGames.id })
            .pipe(Effect.map(changed), operation("HigherLowerGames.advance")),
        finish: (id, fromScore) =>
          db
            .update(higherLowerGames)
            .set({ finished: true })
            .where(openRound(id, fromScore))
            .returning({ id: higherLowerGames.id })
            .pipe(Effect.map(changed), operation("HigherLowerGames.finish")),
      });
    }),
  );
}
