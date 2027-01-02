import { NodeRuntime } from "@effect/platform-node";
import { DatabaseLive, MigrationsLive } from "@would-you/database";
import { Effect, Layer } from "effect";
import { MigrationConfig } from "./config/migration-config.ts";
import { LiveDatabaseError } from "./errors/migration-errors.ts";
import { Mongo } from "./services/mongo.ts";
import { Report } from "./services/report.ts";
import { Target } from "./services/target.ts";
import { copyAll } from "./steps/copy.ts";
import { verifyCounts } from "./steps/verify.ts";
import { describeError } from "./utils/root-cause.ts";

const MainLive = Layer.mergeAll(Mongo.layer, Target.layer, Report.layer).pipe(
  Layer.provideMerge(MigrationConfig.layer),
  Layer.provideMerge(MigrationsLive),
  Layer.provideMerge(DatabaseLive),
);

const program = Effect.gen(function* () {
  const { overwriteLive } = yield* MigrationConfig;
  const target = yield* Target;
  if ((yield* target.isLive) && !overwriteLive) {
    return yield* new LiveDatabaseError({
      message:
        "The new bot has already used this database, so copying MongoDB over it would undo newer changes. Set MIGRATE_OVERWRITE_LIVE=true to do it anyway.",
    });
  }
  yield* copyAll;
  yield* verifyCounts;
});

program.pipe(
  Effect.provide(MainLive),
  Effect.tapError((error) => Effect.logError(`The copy stopped: ${describeError(error)}`)),
  NodeRuntime.runMain({ disableErrorReporting: true }),
);
