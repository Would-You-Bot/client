import { Effect } from "effect";
import { type QuestionMessage, questionMessage } from "../cards/games/question-card.ts";
import { QUESTION_GAMES, type QuestionGameId } from "../constants/questions.ts";
import { Discord } from "../services/discord.ts";
import type { AnyContext, ComponentHandler } from "../types/handler.ts";
import { notice } from "../utils/components.ts";
import { replayHandler } from "./replay.ts";

export const addReactions = Effect.fn("addReactions")(
  function* (channelId: string, messageId: string, reactions: QuestionMessage["reactions"]) {
    const { call } = yield* Discord;
    yield* Effect.forEach(
      reactions,
      (reaction) =>
        call("addReaction", (api) =>
          api.channels.addMessageReaction(channelId, messageId, encodeURIComponent(reaction)),
        ),
      { discard: true },
    );
  },
  Effect.catch((error) => Effect.logWarning("The vote reactions could not be added", error)),
);

const sendNext = Effect.fn("sendNextQuestion")(function* (context: AnyContext, game: QuestionGameId) {
  const { followUp } = yield* Discord;
  const message = yield* questionMessage(context, game);
  if (message === null) {
    yield* followUp(context.interaction, notice("There are no questions of this type yet.", "warning"));
    return;
  }
  const sent = yield* followUp(context.interaction, message.body);
  yield* addReactions(sent.channel_id, sent.id, message.reactions);
});

const replay = (game: QuestionGameId) =>
  replayHandler(QUESTION_GAMES[game].replayId, (context) => sendNext(context, game));

export const questionButtons: ReadonlyArray<ComponentHandler> = [
  replay("wouldyourather"),
  replay("neverhaveiever"),
  replay("wwyd"),
  replay("topic"),
  replay("truth"),
  replay("dare"),
  replay("random"),
];
