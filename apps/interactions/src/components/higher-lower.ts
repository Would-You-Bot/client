import { HigherLowerGames, Users } from "@would-you/database";
import type { HigherLowerAnswer, HigherLowerGame, HigherLowerGuess } from "@would-you/domain";
import { Effect } from "effect";
import { lossCard, roundCard, roundOf } from "../cards/games/higher-lower-card.ts";
import { Discord } from "../services/discord.ts";
import type { AnyContext, ComponentContext, ComponentHandler } from "../types/handler.ts";
import { cardFormat } from "../utils/card-format.ts";
import { notice } from "../utils/components.ts";
import { isCorrectGuess, pickItem } from "../utils/higher-lower.ts";
import { deferUpdate, replyNotice } from "../utils/replies.ts";
import { replayHandler } from "./replay.ts";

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
  const message = (yield* roundCard(context, game.id, 0, { previous, current })).toMessage({
    format: cardFormat(context.guild),
  });
  yield* target === "reply"
    ? editReply(context.interaction, message)
    : followUp(context.interaction, message);
});

const endGame = Effect.fn("higherLower.end")(function* (
  context: ComponentContext,
  game: HigherLowerGame,
  answer: HigherLowerAnswer,
) {
  const { editReply } = yield* Discord;
  if (!(yield* (yield* HigherLowerGames).finish(game.id, game.score, answer))) return;
  if (game.score > 0) yield* (yield* Users).recordScore(game.creatorId, game.guildId, game.score);
  const card = yield* lossCard(context, game);
  yield* editReply(context.interaction, card.toUpdateOf(context.interaction.message));
});

const playRound = Effect.fn("higherLower.play")(function* (
  context: ComponentContext,
  game: HigherLowerGame,
  guess: HigherLowerGuess,
) {
  const { editReply, followUp } = yield* Discord;
  const round = roundOf(game);
  if (round === null) return;
  const answer = { guess, correct: isCorrectGuess(guess, round.previous.value, round.current.value) };
  if (!answer.correct) {
    yield* endGame(context, game, answer);
    return;
  }

  const next = yield* pickItem([...game.previousItemIds, game.currentItemId]);
  if (next === null) {
    yield* endGame(context, game, answer);
    yield* followUp(context.interaction, notice("There is no more data available!", "warning"));
    return;
  }
  if (!(yield* (yield* HigherLowerGames).advance(game.id, game.score, next.id, answer))) return;
  const card = yield* roundCard(context, game.id, game.score + 1, { previous: round.current, current: next });
  yield* editReply(context.interaction, card.toUpdateOf(context.interaction.message));
});

const guessButton = (guess: HigherLowerGuess): ComponentHandler => ({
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

export const higherLowerComponents: ReadonlyArray<ComponentHandler> = [
  guessButton("higher"),
  guessButton("lower"),
  replayHandler("higherlower", (context) => startGame(context, "followUp")),
];
