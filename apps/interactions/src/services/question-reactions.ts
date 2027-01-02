import { QuestionMessages, type UncheckedMessage } from "@would-you/database";
import { Clock, Context, Effect, Layer } from "effect";
import { REACTION_BATCH_SIZE, REACTION_CONCURRENCY } from "../constants/stats.ts";
import { reactionCounts } from "../utils/reaction-counts.ts";
import { Discord } from "./discord.ts";

const DAY_MS = 86_400_000;

export class QuestionReactions extends Context.Service<
  QuestionReactions,
  { readonly collect: Effect.Effect<void> }
>()("@would-you/interactions/services/QuestionReactions") {
  static readonly layer = Layer.effect(
    QuestionReactions,
    Effect.gen(function* () {
      const { call } = yield* Discord;
      const messages = yield* QuestionMessages;

      const collectOne = ({ channelId, id, messageId }: UncheckedMessage) =>
        call("questionReactions", (api) => api.channels.getMessage(channelId, messageId)).pipe(
          Effect.map(({ reactions }) => reactionCounts(reactions)),
          Effect.catchIf(
            ({ status }) => status === 403 || status === 404,
            () => Effect.succeed(null),
          ),
          Effect.flatMap((counts) => messages.saveReactions(id, counts)),
          Effect.catch((error) => Effect.logWarning("The reactions of a question could not be read", error)),
        );

      const collect = Effect.gen(function* () {
        const dayAgo = new Date((yield* Clock.currentTimeMillis) - DAY_MS);
        yield* Effect.forEach(yield* messages.unchecked(dayAgo, REACTION_BATCH_SIZE), collectOne, {
          concurrency: REACTION_CONCURRENCY,
          discard: true,
        });
      }).pipe(
        Effect.catch((error) => Effect.logError("The reactions could not be collected", error)),
        Effect.withSpan("QuestionReactions.collect"),
      );

      return QuestionReactions.of({ collect });
    }),
  );
}
