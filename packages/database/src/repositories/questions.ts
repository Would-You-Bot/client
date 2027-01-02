import type { Question, QuestionType } from "@would-you/domain";
import { and, count, eq, notExists, notInArray, sql } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";
import { Array, Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { guildQuestions, questions, usedQuestions } from "../schema/index.ts";
import { excluded } from "../utils/excluded.ts";
import { firstOrNull, operation } from "../utils/query.ts";

export interface PickQuestion {
  readonly type: QuestionType;
  readonly source: "regular" | "mixed" | "custom";
  readonly guildId: string | null;
  readonly avoidRepeats: boolean;
}

export type PickedQuestion = Question & { readonly custom: boolean };

const SEED_BATCH_SIZE = 500;

export class Questions extends Context.Service<
  Questions,
  {
    readonly pick: (input: PickQuestion) => Effect.Effect<PickedQuestion | null, DatabaseError>;
    readonly seed: (questions: ReadonlyArray<Question>) => Effect.Effect<void, DatabaseError>;
    readonly removeAllExcept: (ids: ReadonlyArray<string>) => Effect.Effect<number, DatabaseError>;
    readonly count: Effect.Effect<number, DatabaseError>;
  }
>()("@would-you/database/repositories/Questions") {
  static readonly layer = Layer.effect(
    Questions,
    Effect.gen(function* () {
      const db = yield* Database;

      const unused = (
        guildId: string,
        type: QuestionType,
        custom: boolean,
        questionId: typeof questions.id | typeof guildQuestions.id,
      ) =>
        notExists(
          db
            .select({ found: sql`1` })
            .from(usedQuestions)
            .where(
              and(
                eq(usedQuestions.guildId, guildId),
                eq(usedQuestions.type, type),
                eq(usedQuestions.custom, custom),
                eq(usedQuestions.questionId, questionId),
              ),
            ),
        );

      const regularPool = ({ type, guildId, avoidRepeats }: PickQuestion) =>
        db
          .select({
            id: questions.id,
            type: questions.type,
            question: questions.question,
            translations: questions.translations,
            custom: sql<boolean>`false`.as("custom"),
          })
          .from(questions)
          .where(
            and(
              eq(questions.type, type),
              avoidRepeats && guildId !== null ? unused(guildId, type, false, questions.id) : undefined,
            ),
          );

      const customPool = (guildId: string, { type, avoidRepeats }: PickQuestion) =>
        db
          .select({
            id: guildQuestions.id,
            type: guildQuestions.type,
            question: guildQuestions.question,
            translations: sql<Question["translations"]>`'{}'::jsonb`.as("translations"),
            custom: sql<boolean>`true`.as("custom"),
          })
          .from(guildQuestions)
          .where(
            and(
              eq(guildQuestions.guildId, guildId),
              eq(guildQuestions.type, type),
              avoidRepeats ? unused(guildId, type, true, guildQuestions.id) : undefined,
            ),
          );

      const draw = (input: PickQuestion) => {
        const { guildId, source } = input;
        const random = sql`random()`;
        if (guildId === null || source === "regular") {
          return regularPool(input).orderBy(random).limit(1).pipe(Effect.map(firstOrNull));
        }
        if (source === "custom") {
          return customPool(guildId, input).orderBy(random).limit(1).pipe(Effect.map(firstOrNull));
        }
        const pool = unionAll(regularPool(input), customPool(guildId, input)).as("pool");
        return db
          .select()
          .from(pool)
          .orderBy(sql`(${pool.custom} = (SELECT random() < 0.5)) DESC`, random)
          .limit(1)
          .pipe(Effect.map(firstOrNull));
      };

      const pick = Effect.fnUntraced(function* (input: PickQuestion) {
        const { guildId, type } = input;
        const avoidRepeats = input.avoidRepeats && guildId !== null;
        let question: PickedQuestion | null = yield* draw({ ...input, avoidRepeats });
        if (question === null && avoidRepeats) {
          yield* db
            .delete(usedQuestions)
            .where(and(eq(usedQuestions.guildId, guildId), eq(usedQuestions.type, type)));
          question = yield* draw({ ...input, avoidRepeats });
        }
        if (question === null && input.source === "custom") {
          question = yield* draw({ ...input, source: "regular", avoidRepeats: false });
        }
        if (question !== null && avoidRepeats) {
          yield* db
            .insert(usedQuestions)
            .values({ guildId, type: question.type, custom: question.custom, questionId: question.id })
            .onConflictDoNothing();
        }
        return question;
      }, operation("Questions.pick"));

      return Questions.of({
        pick,
        seed: (items) =>
          Effect.forEach(
            Array.chunksOf(items, SEED_BATCH_SIZE),
            (batch) =>
              db
                .insert(questions)
                .values([...batch])
                .onConflictDoUpdate({
                  target: questions.id,
                  set: {
                    type: excluded(questions.type),
                    question: excluded(questions.question),
                    translations: excluded(questions.translations),
                  },
                }),
            { discard: true },
          ).pipe(operation("Questions.seed")),
        removeAllExcept: (ids) =>
          db
            .delete(questions)
            .where(notInArray(questions.id, [...ids]))
            .returning({ id: questions.id })
            .pipe(
              Effect.map((removed) => removed.length),
              operation("Questions.removeAllExcept"),
            ),
        count: db
          .select({ count: count() })
          .from(questions)
          .pipe(
            Effect.map(([row]) => row?.count ?? 0),
            operation("Questions.count"),
          ),
      });
    }),
  );
}
