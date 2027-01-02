import { NodeRuntime } from "@effect/platform-node";
import { DatabaseLive } from "@would-you/database";
import { Effect, Layer } from "effect";
import { DiscordConfig } from "./config/discord-config.ts";
import { DiscordHistory } from "./services/discord-history.ts";
import { VotedMessages } from "./services/voted-messages.ts";
import { importQuestions } from "./steps/import-questions.ts";
import { describeError } from "./utils/root-cause.ts";

const ImportLive = Layer.mergeAll(DiscordHistory.layer, VotedMessages.layer).pipe(
  Layer.provide(DiscordConfig.layer),
  Layer.provide(DatabaseLive),
);

importQuestions.pipe(
  Effect.provide(ImportLive),
  Effect.tapError((error) => Effect.logError(`The import stopped: ${describeError(error)}`)),
  NodeRuntime.runMain({ disableErrorReporting: true }),
);
