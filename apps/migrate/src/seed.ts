import { readFile } from "node:fs/promises";
import { NodeRuntime } from "@effect/platform-node";
import { DATA_DIRECTORY } from "@would-you/content";
import { DatabaseLive, MigrationsLive, Questions } from "@would-you/database";
import { Question } from "@would-you/domain";
import { Effect, Layer, Schema } from "effect";

const SeedLive = Questions.layer.pipe(Layer.provideMerge(MigrationsLive), Layer.provideMerge(DatabaseLive));

const program = Effect.gen(function* () {
  const questions = yield* Questions;
  const file = yield* Effect.promise(() => readFile(new URL("questions.json", DATA_DIRECTORY), "utf8"));
  const seed = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.NonEmptyArray(Question)))(file);
  yield* questions.seed(seed);
  const removed = yield* questions.removeAllExcept(seed.map(({ id }) => id));
  yield* Effect.logInfo(`Seeded ${seed.length} questions and removed ${removed} old ones`);
});

program.pipe(Effect.provide(SeedLive), NodeRuntime.runMain);
