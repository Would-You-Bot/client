import { Database, DatabaseError } from "@would-you/database";
import {
  guilds,
  questionImports,
  questionMessages,
  questions,
  voteEntries,
  votes,
} from "@would-you/database/schema";
import type { Question } from "@would-you/domain";
import { and, asc, eq, exists, isNotNull, isNull, notExists } from "drizzle-orm";
import { Array, Context, Effect, Layer } from "effect";
import { INSERT_SIZE } from "../constants/question-import.ts";
import type { FoundQuestion, VotedChannel } from "../types/question-import.ts";

const failed = (operation: string) => (cause: unknown) => new DatabaseError({ operation, cause });

export interface ChannelResult {
  readonly channelId: string;
  readonly status: number;
  readonly missing: number;
  readonly found: ReadonlyArray<FoundQuestion>;
}

export class VotedMessages extends Context.Service<
  VotedMessages,
  {
    readonly channels: Effect.Effect<ReadonlyArray<VotedChannel>, DatabaseError>;
    readonly questions: Effect.Effect<ReadonlyMap<string, Question>, DatabaseError>;
    readonly save: (result: ChannelResult) => Effect.Effect<void, DatabaseError>;
  }
>()("@would-you/migrate/services/VotedMessages") {
  static readonly layer = Layer.effect(
    VotedMessages,
    Effect.gen(function* () {
      const db = yield* Database;

      const channels = db
        .select({
          id: votes.id,
          channelId: votes.channelId,
          sentAt: votes.createdAt,
          language: guilds.language,
        })
        .from(votes)
        .leftJoin(guilds, eq(guilds.guildId, votes.guildId))
        .leftJoin(questionImports, eq(questionImports.channelId, votes.channelId))
        .where(
          and(
            isNotNull(votes.guildId),
            isNull(questionImports.channelId),
            exists(db.select().from(voteEntries).where(eq(voteEntries.voteId, votes.id))),
            notExists(db.select().from(questionMessages).where(eq(questionMessages.id, votes.id))),
          ),
        )
        .orderBy(asc(votes.createdAt))
        .pipe(
          Effect.map((rows) =>
            [...Map.groupBy(rows, ({ channelId }) => channelId)]
              .map(([channelId, channelVotes]) => ({ channelId, votes: channelVotes }))
              .sort((first, second) => second.votes.length - first.votes.length),
          ),
          Effect.mapError(failed("VotedMessages.channels")),
        );

      const save = ({ channelId, found, missing, status }: ChannelResult) =>
        db
          .transaction(() =>
            Effect.gen(function* () {
              const rows = found.map(({ language, question, vote }) => ({
                id: vote.id,
                questionId: question.id,
                custom: false,
                imported: true,
                type: question.type,
                language,
                place: "server" as const,
                sentAt: vote.sentAt,
              }));
              for (const chunk of Array.chunksOf(rows, INSERT_SIZE)) {
                yield* db.insert(questionMessages).values(chunk).onConflictDoNothing();
              }
              yield* db
                .insert(questionImports)
                .values({ channelId, status, missing, found: found.length })
                .onConflictDoNothing();
            }),
          )
          .pipe(Effect.mapError(failed("VotedMessages.save")));

      return VotedMessages.of({
        channels,
        save,
        questions: db
          .select()
          .from(questions)
          .pipe(
            Effect.map((rows) => new Map(rows.map((question) => [question.id, question]))),
            Effect.mapError(failed("VotedMessages.questions")),
          ),
      });
    }),
  );
}
