import { NodeRuntime } from "@effect/platform-node";
import { Effect } from "effect";
import { DatabaseLive, runMigrations } from "../src/index.ts";

runMigrations.pipe(
  Effect.andThen(Effect.logInfo("The database is up to date")),
  Effect.provide(DatabaseLive),
  NodeRuntime.runMain,
);
