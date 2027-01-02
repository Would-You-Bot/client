import type { HigherLowerAnswer, HigherLowerGame } from "@would-you/domain";
import { and, eq, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { higherLowerGames, higherLowerRounds } from "../schema/index.ts";
import { firstOrNull, operation } from "../utils/query.ts";

const openRound = (id: string, fromScore: number) =>
  and(
    eq(higherLowerGames.id, id),
    eq(higherLowerGames.score, fromScore),
    eq(higherLowerGames.finished, false),
  );

export class HigherLowerGames extends Context.Service<
  HigherLowerGames,
  {
    readonly create: (game: HigherLowerGame) => Effect.Effect<void, DatabaseError>;
    readonly find: (id: string) => Effect.Effect<HigherLowerGame | null, DatabaseError>;
    readonly advance: (
      id: string,
      fromScore: number,
      nextItemId: string,
      answer: HigherLowerAnswer,
    ) => Effect.Effect<boolean, DatabaseError>;
    readonly finish: (
      id: string,
      fromScore: number,
      answer: HigherLowerAnswer,
    ) => Effect.Effect<boolean, DatabaseError>;
  }
>()("@would-you/database/repositories/HigherLowerGames") {
  static readonly layer = Layer.effect(
    HigherLowerGames,
    Effect.gen(function* () {
      const db = yield* Database;

      const showRound = (gameId: string, round: number, previousItemId: string, currentItemId: string) =>
        db
          .insert(higherLowerRounds)
          .values({ gameId, round, previousItemId, currentItemId })
          .onConflictDoNothing();

      const answerRound = (gameId: string, round: number, answer: HigherLowerAnswer) =>
        db
          .update(higherLowerRounds)
          .set(answer)
          .where(and(eq(higherLowerRounds.gameId, gameId), eq(higherLowerRounds.round, round)));

      return HigherLowerGames.of({
        create: Effect.fnUntraced(function* ({ previousItemIds, ...game }) {
          yield* db.insert(higherLowerGames).values({ ...game, previousItemIds: [...previousItemIds] });
          const previous = previousItemIds.at(-1);
          if (previous !== undefined) yield* showRound(game.id, game.score, previous, game.currentItemId);
        }, operation("HigherLowerGames.create")),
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
        advance: Effect.fnUntraced(function* (id, fromScore, nextItemId, answer) {
          const [game] = yield* db
            .update(higherLowerGames)
            .set({
              score: sql`${higherLowerGames.score} + 1`,
              previousItemIds: sql`array_append(${higherLowerGames.previousItemIds}, ${higherLowerGames.currentItemId})`,
              currentItemId: nextItemId,
            })
            .where(openRound(id, fromScore))
            .returning({ previousItemIds: higherLowerGames.previousItemIds });
          if (game === undefined) return false;
          yield* answerRound(id, fromScore, answer);
          yield* showRound(id, fromScore + 1, game.previousItemIds.at(-1) ?? nextItemId, nextItemId);
          return true;
        }, operation("HigherLowerGames.advance")),
        finish: Effect.fnUntraced(function* (id, fromScore, answer) {
          const finished = yield* db
            .update(higherLowerGames)
            .set({ finished: true })
            .where(openRound(id, fromScore))
            .returning({ id: higherLowerGames.id });
          if (finished.length === 0) return false;
          yield* answerRound(id, fromScore, answer);
          return true;
        }, operation("HigherLowerGames.finish")),
      });
    }),
  );
}
