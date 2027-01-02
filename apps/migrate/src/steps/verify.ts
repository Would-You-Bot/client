import { Effect, Option } from "effect";
import { MigrationConfig } from "../config/migration-config.ts";
import { COLLECTIONS, QUESTION_COLLECTIONS } from "../constants/collections.ts";
import { USED_QUESTION_FIELDS } from "../constants/legacy.ts";
import { CountMismatchError } from "../errors/migration-errors.ts";
import { Mongo } from "../services/mongo.ts";
import { Report } from "../services/report.ts";
import { Target } from "../services/target.ts";
import type { TableName } from "../types/rows.ts";

const NOTE_LABELS = { skipped: "Skipped", repaired: "Repaired", filled: "Filled the default for" } as const;

const sizeOf = (field: string) => ({ $size: { $ifNull: [`$${field}`, []] } });

const sourceCounts = Effect.gen(function* () {
  const mongo = yield* Mongo;
  const questions = yield* Effect.forEach(QUESTION_COLLECTIONS, mongo.count);
  return yield* Effect.all(
    {
      questions: Effect.succeed(questions.reduce((total, count) => total + count, 0)),
      guilds: mongo.count(COLLECTIONS.guilds),
      guildQuestions: mongo.sum(COLLECTIONS.guilds, sizeOf("customMessages")),
      guildScores: mongo.sum(COLLECTIONS.guilds, sizeOf("gameScores")),
      guildReplayChannels: mongo.sum(COLLECTIONS.guilds, sizeOf("replayChannels")),
      guildChannelModes: mongo.sum(COLLECTIONS.guilds, sizeOf("channelTypes")),
      usedQuestions: mongo.sum(COLLECTIONS.usedQuestions, {
        $add: USED_QUESTION_FIELDS.map(([field]) => sizeOf(field)),
      }),
      users: mongo.count(COLLECTIONS.users),
      votes: mongo.count(COLLECTIONS.votes),
      voteEntries: mongo.sum(COLLECTIONS.votes, { $add: [sizeOf("votes.op_one"), sizeOf("votes.op_two")] }),
      higherLowerGames: mongo.count(COLLECTIONS.higherLowerGames),
      channelWebhooks: mongo.count(COLLECTIONS.webhooks),
    },
    { concurrency: 4 },
  );
});

export const verifyCounts = Effect.gen(function* () {
  const { since } = yield* MigrationConfig;
  const target = yield* Target;
  const report = yield* Report;

  for (const { kind, table, reason, count } of yield* report.list) {
    const message = `${NOTE_LABELS[kind]} ${count} in ${table}: ${reason}`;
    yield* kind === "skipped" ? Effect.logWarning(message) : Effect.logInfo(message);
  }

  const counts = yield* sourceCounts;
  const mismatches: Array<string> = [];
  for (const [table, source] of Object.entries(counts) as Array<[TableName, number]>) {
    const skipped = yield* report.skipped(table);
    const migrated = yield* target.count(table);
    const matches = migrated === source - skipped;
    yield* Effect.logInfo(
      `${table}: ${source} in MongoDB, ${skipped} skipped, ${migrated} in Postgres${matches ? "" : " (differs)"}`,
    );
    if (!matches) mismatches.push(table);
  }
  if (mismatches.length === 0) return;
  const message = `Row counts differ for ${mismatches.join(", ")}`;
  if (Option.isSome(since)) {
    yield* Effect.logWarning(`${message}. Skipped rows of earlier runs are not counted in a partial run`);
  } else {
    return yield* new CountMismatchError({ message });
  }
});
