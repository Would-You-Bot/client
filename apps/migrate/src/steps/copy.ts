import { Effect, Option, Redacted, Stream } from "effect";
import type { Document } from "mongodb";
import { MigrationConfig } from "../config/migration-config.ts";
import { COLLECTIONS, QUESTION_COLLECTIONS } from "../constants/collections.ts";
import { Mongo } from "../services/mongo.ts";
import { Report } from "../services/report.ts";
import { Target } from "../services/target.ts";
import { transformGuild } from "../transforms/guild.ts";
import { transformHigherLowerGame } from "../transforms/higher-lower-game.ts";
import { transformQuestion } from "../transforms/question.ts";
import { transformUsedQuestions } from "../transforms/used-questions.ts";
import { transformUser } from "../transforms/user.ts";
import { transformVote } from "../transforms/vote.ts";
import { transformWebhooks } from "../transforms/webhooks.ts";
import type { MongoDocument } from "../types/mongo-document.ts";
import type { Transformed } from "../types/rows.ts";
import { mergeTransformed } from "../utils/merge-transformed.ts";

interface CopyOptions {
  readonly collection: string;
  readonly transform: (document: MongoDocument) => Transformed;
  readonly filter?: Document;
  readonly batchSize?: number;
}

const copyCollection = Effect.fn("copyCollection")(function* (options: CopyOptions) {
  const mongo = yield* Mongo;
  const target = yield* Target;
  const report = yield* Report;
  const documents = yield* mongo.read(options.collection, options.filter).pipe(
    Stream.grouped(options.batchSize ?? 1000),
    Stream.mapEffect(
      (batch) => {
        const result = mergeTransformed(batch.map(options.transform));
        return target.write(result).pipe(Effect.andThen(report.add(result.notes)), Effect.as(batch.length));
      },
      { concurrency: 4 },
    ),
    Stream.runFold(
      () => 0,
      (total, size) => total + size,
    ),
  );
  yield* Effect.logInfo(`Copied ${documents} documents from ${options.collection}`);
});

const copyWebhooks = Effect.gen(function* () {
  const { encryptionKey } = yield* MigrationConfig;
  const mongo = yield* Mongo;
  const target = yield* Target;
  const report = yield* Report;
  const documents = yield* Stream.runCollect(mongo.read(COLLECTIONS.webhooks));
  const key = Option.match(encryptionKey, { onNone: () => null, onSome: Redacted.value });
  const result = yield* Effect.promise(() => transformWebhooks(documents, key));
  yield* target.write(result);
  yield* report.add(result.notes);
  yield* Effect.logInfo(`Copied ${documents.length} documents from ${COLLECTIONS.webhooks}`);
});

export const copyAll = Effect.gen(function* () {
  const { since } = yield* MigrationConfig;
  const target = yield* Target;
  const filter = Option.match(since, {
    onNone: () => ({}),
    onSome: (date) => ({ $or: [{ updatedAt: { $gte: date } }, { updatedAt: { $exists: false } }] }),
  });

  yield* Effect.forEach(QUESTION_COLLECTIONS, (collection) =>
    copyCollection({ collection, transform: transformQuestion }),
  );
  yield* copyCollection({ collection: COLLECTIONS.guilds, transform: transformGuild, filter });
  const knownGuilds = yield* target.guildIds;
  yield* Effect.all(
    [
      copyCollection({
        collection: COLLECTIONS.usedQuestions,
        transform: (document) => transformUsedQuestions(document, knownGuilds),
        batchSize: 200,
      }),
      copyCollection({ collection: COLLECTIONS.users, transform: transformUser, filter }),
      copyCollection({ collection: COLLECTIONS.votes, transform: transformVote, filter }),
      copyCollection({
        collection: COLLECTIONS.higherLowerGames,
        transform: transformHigherLowerGame,
        filter,
      }),
      copyWebhooks,
    ],
    { concurrency: 2, discard: true },
  );
});
