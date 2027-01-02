import { HigherLowerGames, Users } from "@would-you/database";
import type { HigherLowerGame } from "@would-you/domain";
import { Effect } from "effect";
import { lossMessage, roundMessage, roundOf } from "../cards/higher-lower.ts";
import { Discord } from "../services/discord.ts";
import type { AnyContext, ComponentContext, ComponentHandler } from "../types/handler.ts";
import { notice } from "../utils/components.ts";
import { isCorrectGuess, pickItem } from "../utils/higher-lower.ts";
import { canSendMessages, isV2 } from "../utils/interactions.ts";
import { keepVotingButtons } from "../utils/old-messages.ts";
import { deferUpdate, replyNotice, update } from "../utils/replies.ts";

type Target = "reply" | "followUp";

export const startGame = Effect.fn("higherLower.start")(function* (context: AnyContext, target: Target) {
  const { editReply, followUp } = yield* Discord;
  const previous = yield* pickItem([]);
  const current = yield* pickItem(previous === null ? [] : [previous.id]);
  if (previous === null || current === null) return;

  const game: HigherLowerGame = {
    id: crypto.randomUUID(),
    creatorId: context.user.id,
    guildId: context.guild?.guildId ?? null,
    score: 0,
    currentItemId: current.id,
    previousItemIds: [previous.id],
    finished: false,
  };
  yield* (yield* HigherLowerGames).create(game);
  const message = yield* roundMessage(context, game.id, 0, { previous, current }, "embed");
  yield* target === "reply"
    ? editReply(context.interaction, message)
    : followUp(context.interaction, message);
});

const endGame = Effect.fn("higherLower.end")(function* (context: ComponentContext, game: HigherLowerGame) {
  const { editReply } = yield* Discord;
  if (!(yield* (yield* HigherLowerGames).finish(game.id, game.score))) return;
  if (game.score > 0) yield* (yield* Users).recordScore(game.creatorId, game.guildId, game.score);
  const format = isV2(context.interaction.message) ? "v2" : "embed";
  yield* editReply(context.interaction, yield* lossMessage(context, game, format));
});

const playRound = Effect.fn("higherLower.play")(function* (
  context: ComponentContext,
  game: HigherLowerGame,
  guess: "higher" | "lower",
) {
  const { editReply, followUp } = yield* Discord;
  const round = roundOf(game);
  if (round === null || !isCorrectGuess(guess, round.previous.value, round.current.value)) {
    yield* endGame(context, game);
    return;
  }

  const next = yield* pickItem([...game.previousItemIds, game.currentItemId]);
  if (next === null) {
    yield* endGame(context, game);
    yield* followUp(context.interaction, notice("There is no more data available!", "warning"));
    return;
  }
  if (!(yield* (yield* HigherLowerGames).advance(game.id, game.score, next.id))) return;
  const message = yield* roundMessage(
    context,
    game.id,
    game.score + 1,
    { previous: round.current, current: next },
    isV2(context.interaction.message) ? "v2" : "embed",
  );
  yield* editReply(context.interaction, message);
});

const guessButton = (guess: "higher" | "lower"): ComponentHandler => ({
  id: `${guess}_`,
  prefix: true,
  access: "anyone",
  run: Effect.fn(`components.${guess}`)(function* (context, gameId) {
    const game = yield* (yield* HigherLowerGames).find(gameId);
    if (game === null || game.finished || roundOf(game) === null) {
      return replyNotice("This game is no longer available.", "warning");
    }
    if (game.creatorId !== context.user.id) {
      return replyNotice(context.t("HigherLower.error.user", { user: `<@${game.creatorId}>` }), "danger");
    }
    return deferUpdate(playRound(context, game, guess));
  }),
});

const tryAgain: ComponentHandler = {
  id: "higherlower",
  access: "anyone",
  cooldown: true,
  run: (context) => {
    const { guild, interaction, t } = context;
    if (!canSendMessages(interaction)) {
      return Effect.succeed(
        replyNotice("You don't have permission to use this button in this channel!", "danger"),
      );
    }
    return Effect.succeed(
      update(
        keepVotingButtons(interaction.message),
        guild !== null && !guild.replayEnabled
          ? Effect.flatMap(Discord, ({ followUp }) =>
              followUp(interaction, notice(t("Rather.replays.disabled"), "warning")),
            )
          : startGame(context, "followUp"),
      ),
    );
  },
};

export const higherLowerComponents: ReadonlyArray<ComponentHandler> = [
  guessButton("higher"),
  guessButton("lower"),
  tryAgain,
];
