import type { CustomQuestion, PendingQuestion, QuestionType } from "@would-you/domain";
import { and, asc, count, eq, gt, lt, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { guildQuestions, pendingQuestions } from "../schema/index.ts";
import { firstOrNull, operation } from "../utils/query.ts";

const PENDING = {
  id: pendingQuestions.id,
  guildId: pendingQuestions.guildId,
  type: pendingQuestions.type,
  original: pendingQuestions.original,
  suggestion: pendingQuestions.suggestion,
};

const matches = (guildId: string, id: string) =>
  and(eq(guildQuestions.guildId, guildId), eq(guildQuestions.id, id));

export class GuildQuestions extends Context.Service<
  GuildQuestions,
  {
    readonly list: (
      guildId: string,
      type?: QuestionType,
    ) => Effect.Effect<ReadonlyArray<CustomQuestion>, DatabaseError>;
    readonly counts: (
      guildId: string,
    ) => Effect.Effect<Readonly<Partial<Record<QuestionType, number>>>, DatabaseError>;
    readonly add: (questions: ReadonlyArray<CustomQuestion>) => Effect.Effect<number, DatabaseError>;
    readonly reword: (guildId: string, id: string, question: string) => Effect.Effect<void, DatabaseError>;
    readonly remove: (guildId: string, id: string) => Effect.Effect<boolean, DatabaseError>;
    readonly removeAll: (guildId: string) => Effect.Effect<number, DatabaseError>;
    readonly suggest: (question: PendingQuestion) => Effect.Effect<void, DatabaseError>;
    readonly takeSuggestion: (
      guildId: string,
      id: string,
    ) => Effect.Effect<PendingQuestion | null, DatabaseError>;
  }
>()("@would-you/database/repositories/GuildQuestions") {
  static readonly layer = Layer.effect(
    GuildQuestions,
    Effect.gen(function* () {
      const db = yield* Database;

      return GuildQuestions.of({
        list: (guildId, type) =>
          db
            .select({
              guildId: guildQuestions.guildId,
              id: guildQuestions.id,
              type: guildQuestions.type,
              question: guildQuestions.question,
            })
            .from(guildQuestions)
            .where(
              and(
                eq(guildQuestions.guildId, guildId),
                type === undefined ? undefined : eq(guildQuestions.type, type),
              ),
            )
            .orderBy(asc(guildQuestions.type), asc(guildQuestions.position))
            .pipe(operation("GuildQuestions.list")),
        counts: (guildId) =>
          db
            .select({ type: guildQuestions.type, count: count() })
            .from(guildQuestions)
            .where(eq(guildQuestions.guildId, guildId))
            .groupBy(guildQuestions.type)
            .pipe(
              Effect.map((rows) => Object.fromEntries(rows.map((row) => [row.type, row.count]))),
              operation("GuildQuestions.counts"),
            ),
        add: (questions) =>
          questions.length === 0
            ? Effect.succeed(0)
            : db
                .insert(guildQuestions)
                .values(questions.map(({ guildId, id, type, question }) => ({ guildId, id, type, question })))
                .onConflictDoNothing()
                .returning({ id: guildQuestions.id })
                .pipe(
                  Effect.map((rows) => rows.length),
                  operation("GuildQuestions.add"),
                ),
        reword: (guildId, id, question) =>
          db
            .update(guildQuestions)
            .set({ question })
            .where(matches(guildId, id))
            .pipe(Effect.asVoid, operation("GuildQuestions.reword")),
        remove: (guildId, id) =>
          db
            .delete(guildQuestions)
            .where(matches(guildId, id))
            .returning({ id: guildQuestions.id })
            .pipe(
              Effect.map((rows) => rows.length > 0),
              operation("GuildQuestions.remove"),
            ),
        removeAll: (guildId) =>
          db
            .delete(guildQuestions)
            .where(eq(guildQuestions.guildId, guildId))
            .returning({ id: guildQuestions.id })
            .pipe(
              Effect.map((rows) => rows.length),
              operation("GuildQuestions.removeAll"),
            ),
        suggest: ({ id, guildId, type, original, suggestion }) =>
          db
            .delete(pendingQuestions)
            .where(lt(pendingQuestions.expiresAt, sql`now()`))
            .pipe(
              Effect.andThen(
                db.insert(pendingQuestions).values({
                  id,
                  guildId,
                  type,
                  original,
                  suggestion,
                  expiresAt: sql`now() + interval '10 minutes'`,
                }),
              ),
              Effect.asVoid,
              operation("GuildQuestions.suggest"),
            ),
        takeSuggestion: (guildId, id) =>
          db
            .delete(pendingQuestions)
            .where(
              and(
                eq(pendingQuestions.guildId, guildId),
                eq(pendingQuestions.id, id),
                gt(pendingQuestions.expiresAt, sql`now()`),
              ),
            )
            .returning(PENDING)
            .pipe(Effect.map(firstOrNull), operation("GuildQuestions.takeSuggestion")),
      });
    }),
  );
}
