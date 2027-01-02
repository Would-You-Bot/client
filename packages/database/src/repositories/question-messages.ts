import type { QuestionMessageRecord, ReactionCounts, VoteCounts } from "@would-you/domain";
import { and, asc, desc, eq, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { questionMessages, voteEntries } from "../schema/index.ts";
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
    readonly sharedVotes: (id: string) => Effect.Effect<VoteCounts, DatabaseError>;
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

      const sharedVotes = (id: string) => {
        const asked = db
          .select({ questionId: questionMessages.questionId })
          .from(questionMessages)
          .where(and(eq(questionMessages.id, id), eq(questionMessages.custom, false)));
        const latest = db
          .selectDistinctOn([voteEntries.userId], { option: voteEntries.option })
          .from(voteEntries)
          .innerJoin(questionMessages, eq(questionMessages.id, voteEntries.voteId))
          .where(and(eq(questionMessages.questionId, sql`(${asked})`), eq(questionMessages.custom, false)))
          .orderBy(voteEntries.userId, desc(questionMessages.sentAt))
          .as("latest");
        return db
          .select({
            one: sql<number>`(count(*) FILTER (WHERE ${latest.option} = 'one'))::int`,
            two: sql<number>`(count(*) FILTER (WHERE ${latest.option} = 'two'))::int`,
          })
          .from(latest)
          .pipe(Effect.map(([row]) => row ?? { one: 0, two: 0 }));
      };

      return QuestionMessages.of({
        sharedVotes: (id) => sharedVotes(id).pipe(operation("QuestionMessages.sharedVotes")),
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
