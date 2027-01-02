import {
  type StatementNumber,
  TWO_TRUTHS_KEEP_DAYS,
  TWO_TRUTHS_KEEP_REVEALED_DAYS,
  type TwoTruthsResult,
  type TwoTruthsRound,
} from "@would-you/domain";
import { and, asc, count, eq, isNotNull, isNull, lt, lte, or, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { twoTruthsGuesses, twoTruthsRounds, users } from "../schema/index.ts";
import { firstOrNull, operation } from "../utils/query.ts";
import type { SentMessage } from "./question-messages.ts";

const SHOWN_WINNERS = 10;

const countStatement = (statement: StatementNumber) =>
  sql<number>`(count(*) FILTER (WHERE ${eq(twoTruthsGuesses.statement, statement)}))::int`;

const daysAgo = (days: number) => sql`now() - ${days}::int * interval '1 day'`;

export type DueRound = SentMessage & { readonly id: string };

export class TwoTruthsRounds extends Context.Service<
  TwoTruthsRounds,
  {
    readonly create: (round: TwoTruthsRound) => Effect.Effect<void, DatabaseError>;
    readonly find: (id: string) => Effect.Effect<TwoTruthsRound | null, DatabaseError>;
    readonly guess: (
      id: string,
      userId: string,
      statement: StatementNumber,
    ) => Effect.Effect<number | null, DatabaseError>;
    readonly reveal: (round: TwoTruthsRound) => Effect.Effect<TwoTruthsResult, DatabaseError>;
    readonly locate: (id: string, sent: SentMessage) => Effect.Effect<void, DatabaseError>;
    readonly forgetMessage: (id: string) => Effect.Effect<void, DatabaseError>;
    readonly due: (now: Date, limit: number) => Effect.Effect<ReadonlyArray<DueRound>, DatabaseError>;
    readonly remove: (id: string) => Effect.Effect<void, DatabaseError>;
    readonly removeOld: Effect.Effect<void, DatabaseError>;
  }
>()("@would-you/database/repositories/TwoTruthsRounds") {
  static readonly layer = Layer.effect(
    TwoTruthsRounds,
    Effect.gen(function* () {
      const db = yield* Database;

      const winners = ({ id, lie }: TwoTruthsRound) =>
        db
          .select({ userId: twoTruthsGuesses.userId })
          .from(twoTruthsGuesses)
          .leftJoin(users, eq(users.userId, twoTruthsGuesses.userId))
          .where(
            and(
              eq(twoTruthsGuesses.roundId, id),
              eq(twoTruthsGuesses.statement, lie),
              sql`NOT coalesce(${users.votePrivacy}, false)`,
            ),
          )
          .orderBy(asc(twoTruthsGuesses.userId))
          .limit(SHOWN_WINNERS)
          .pipe(Effect.map((rows) => rows.map(({ userId }) => userId)));

      return TwoTruthsRounds.of({
        create: (round) =>
          db.insert(twoTruthsRounds).values(round).pipe(Effect.asVoid, operation("TwoTruthsRounds.create")),
        find: (id) =>
          db
            .select({
              id: twoTruthsRounds.id,
              authorId: twoTruthsRounds.authorId,
              language: twoTruthsRounds.language,
              lie: twoTruthsRounds.lie,
              revealsAt: twoTruthsRounds.revealsAt,
              revealedAt: twoTruthsRounds.revealedAt,
            })
            .from(twoTruthsRounds)
            .where(eq(twoTruthsRounds.id, id))
            .pipe(Effect.map(firstOrNull), operation("TwoTruthsRounds.find")),
        guess: Effect.fnUntraced(function* (id, userId, statement) {
          const { rows } = yield* db.execute(sql`
            INSERT INTO two_truths_guesses (round_id, user_id, statement)
            SELECT id, ${userId}, ${statement}::int FROM two_truths_rounds
            WHERE id = ${id} AND revealed_at IS NULL
            FOR SHARE
            ON CONFLICT (round_id, user_id) DO UPDATE SET statement = excluded.statement
            RETURNING 1`);
          if (rows.length === 0) return null;
          const [total] = yield* db
            .select({ count: count() })
            .from(twoTruthsGuesses)
            .where(eq(twoTruthsGuesses.roundId, id));
          return total?.count ?? 0;
        }, operation("TwoTruthsRounds.guess")),
        reveal: Effect.fnUntraced(function* (round) {
          yield* db
            .update(twoTruthsRounds)
            .set({ revealedAt: sql`now()` })
            .where(and(eq(twoTruthsRounds.id, round.id), isNull(twoTruthsRounds.revealedAt)));
          const [counts] = yield* db
            .select({ one: countStatement(1), two: countStatement(2), three: countStatement(3) })
            .from(twoTruthsGuesses)
            .where(eq(twoTruthsGuesses.roundId, round.id));
          return {
            guesses: [counts?.one ?? 0, counts?.two ?? 0, counts?.three ?? 0] as const,
            winnerIds: yield* winners(round),
          };
        }, operation("TwoTruthsRounds.reveal")),
        locate: (id, sent) =>
          db
            .update(twoTruthsRounds)
            .set(sent)
            .where(and(eq(twoTruthsRounds.id, id), isNull(twoTruthsRounds.revealedAt)))
            .pipe(Effect.asVoid, operation("TwoTruthsRounds.locate")),
        forgetMessage: (id) =>
          db
            .update(twoTruthsRounds)
            .set({ channelId: null, messageId: null })
            .where(eq(twoTruthsRounds.id, id))
            .pipe(Effect.asVoid, operation("TwoTruthsRounds.forgetMessage")),
        due: (now, limit) =>
          db
            .select({
              id: twoTruthsRounds.id,
              channelId: sql<string>`${twoTruthsRounds.channelId}`,
              messageId: sql<string>`${twoTruthsRounds.messageId}`,
            })
            .from(twoTruthsRounds)
            .where(
              and(
                isNotNull(twoTruthsRounds.messageId),
                isNotNull(twoTruthsRounds.channelId),
                lte(twoTruthsRounds.revealsAt, now),
              ),
            )
            .orderBy(asc(twoTruthsRounds.revealsAt))
            .limit(limit)
            .pipe(operation("TwoTruthsRounds.due")),
        remove: (id) =>
          db
            .delete(twoTruthsRounds)
            .where(eq(twoTruthsRounds.id, id))
            .pipe(Effect.asVoid, operation("TwoTruthsRounds.remove")),
        removeOld: db
          .delete(twoTruthsRounds)
          .where(
            or(
              lt(twoTruthsRounds.revealedAt, daysAgo(TWO_TRUTHS_KEEP_REVEALED_DAYS)),
              lt(twoTruthsRounds.createdAt, daysAgo(TWO_TRUTHS_KEEP_DAYS)),
            ),
          )
          .pipe(Effect.asVoid, operation("TwoTruthsRounds.removeOld")),
      });
    }),
  );
}
