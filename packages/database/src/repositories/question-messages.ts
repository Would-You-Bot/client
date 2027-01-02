import type { QuestionMessageRecord, ReactionCounts } from "@would-you/domain";
import { and, asc, eq, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { questionMessages } from "../schema/index.ts";
import { operation } from "../utils/query.ts";

export interface SentMessage {
  readonly channelId: string;
  readonly messageId: string;
}

export type UncheckedMessage = SentMessage & { readonly id: string };

export class QuestionMessages extends Context.Service<
  QuestionMessages,
  {
    readonly record: (message: QuestionMessageRecord) => Effect.Effect<void, DatabaseError>;
    readonly locate: (id: string, sent: SentMessage) => Effect.Effect<void, DatabaseError>;
    readonly unchecked: (
      sentBefore: Date,
      limit: number,
    ) => Effect.Effect<ReadonlyArray<UncheckedMessage>, DatabaseError>;
    readonly saveReactions: (id: string, counts: ReactionCounts | null) => Effect.Effect<void, DatabaseError>;
  }
>()("@would-you/database/repositories/QuestionMessages") {
  static readonly layer = Layer.effect(
    QuestionMessages,
    Effect.gen(function* () {
      const db = yield* Database;

      return QuestionMessages.of({
        record: (message) =>
          db
            .insert(questionMessages)
            .values(message)
            .pipe(Effect.asVoid, operation("QuestionMessages.record")),
        locate: (id, sent) =>
          db
            .update(questionMessages)
            .set(sent)
            .where(eq(questionMessages.id, id))
            .pipe(Effect.asVoid, operation("QuestionMessages.locate")),
        unchecked: (sentBefore, limit) =>
          db
            .select({
              id: questionMessages.id,
              channelId: sql<string>`${questionMessages.channelId}`,
              messageId: sql<string>`${questionMessages.messageId}`,
            })
            .from(questionMessages)
            .where(
              and(
                isNotNull(questionMessages.messageId),
                isNotNull(questionMessages.channelId),
                isNull(questionMessages.reactionsCheckedAt),
                lt(questionMessages.sentAt, sentBefore),
              ),
            )
            .orderBy(asc(questionMessages.sentAt))
            .limit(limit)
            .pipe(operation("QuestionMessages.unchecked")),
        saveReactions: (id, counts) =>
          db
            .update(questionMessages)
            .set({
              reactionsCheckedAt: sql`now()`,
              ...(counts === null
                ? {}
                : {
                    reactionsOne: counts.one,
                    reactionsTwo: counts.two,
                    reactionsTotal: counts.total,
                  }),
            })
            .where(eq(questionMessages.id, id))
            .pipe(Effect.asVoid, operation("QuestionMessages.saveReactions")),
      });
    }),
  );
}
