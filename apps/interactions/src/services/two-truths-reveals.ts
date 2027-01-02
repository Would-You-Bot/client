import { type DatabaseError, type DueRound, TwoTruthsRounds } from "@would-you/database";
import { Clock, Context, Effect, Layer } from "effect";
import { RevealedRoundCard } from "../cards/games/two-truths-card.ts";
import {
  MISSING_ACCESS,
  MISSING_PERMISSIONS,
  UNKNOWN_CHANNEL,
  UNKNOWN_MESSAGE,
} from "../constants/discord.ts";
import { REVEAL_BATCH_SIZE, REVEAL_CONCURRENCY } from "../constants/two-truths.ts";
import type { DiscordError } from "../errors/discord-error.ts";
import { shownRound } from "../utils/two-truths.ts";
import { Discord } from "./discord.ts";

export class TwoTruthsReveals extends Context.Service<
  TwoTruthsReveals,
  { readonly revealDue: Effect.Effect<void> }
>()("@would-you/interactions/services/TwoTruthsReveals") {
  static readonly layer = Layer.effect(
    TwoTruthsReveals,
    Effect.gen(function* () {
      const { call, localize } = yield* Discord;
      const rounds = yield* TwoTruthsRounds;

      const showAnswer = Effect.fnUntraced(function* ({ channelId, id, messageId }: DueRound) {
        const message = yield* call("twoTruthsMessage", (api) =>
          api.channels.getMessage(channelId, messageId),
        );
        const round = yield* rounds.find(id);
        const shown = shownRound(message);
        if (round === null || shown === null) return;
        const result = yield* rounds.reveal(round);
        const body = new RevealedRoundCard(round, shown, result, null).toUpdateOf(message);
        yield* call("twoTruthsReveal", (api) =>
          api.channels.editMessage(channelId, messageId, localize(body)),
        );
      });

      const revealOne = (due: DueRound) =>
        showAnswer(due).pipe(
          Effect.andThen(rounds.forgetMessage(due.id)),
          Effect.catchTag("DiscordError", (error): Effect.Effect<void, DatabaseError | DiscordError> => {
            if (error.code === UNKNOWN_MESSAGE || error.code === UNKNOWN_CHANNEL)
              return rounds.remove(due.id);
            if (error.code === MISSING_ACCESS || error.code === MISSING_PERMISSIONS)
              return rounds.forgetMessage(due.id);
            return Effect.fail(error);
          }),
          Effect.catch((error) => Effect.logWarning("A round could not be revealed", error)),
        );

      const revealDue = Effect.gen(function* () {
        const now = new Date(yield* Clock.currentTimeMillis);
        yield* Effect.forEach(yield* rounds.due(now, REVEAL_BATCH_SIZE), revealOne, {
          concurrency: REVEAL_CONCURRENCY,
          discard: true,
        });
      }).pipe(
        Effect.catch((error) => Effect.logError("The rounds could not be revealed", error)),
        Effect.withSpan("TwoTruthsReveals.revealDue"),
      );

      return TwoTruthsReveals.of({ revealDue });
    }),
  );
}
