import { Votes } from "@would-you/database";
import type { VoteType } from "@would-you/domain";
import { ButtonStyle } from "discord-api-types/v10";
import { Effect, Random } from "effect";
import { EMOJIS } from "../constants/emojis.ts";
import { CLASSIC_REACTIONS, QUESTION_GAMES, type QuestionGameId } from "../constants/questions.ts";
import type { AnyContext } from "../types/handler.ts";
import type { MessageBody } from "../types/message.ts";
import { button, emojiButton, type Row, row } from "../utils/components.ts";
import { gameMessage } from "../utils/game-message.ts";
import { avatarUrl } from "../utils/images.ts";
import { channelIdOf } from "../utils/interactions.ts";
import { channelMode, drawQuestion } from "../utils/questions.ts";
import { promoButton } from "./promo.ts";

export interface QuestionMessage {
  readonly body: MessageBody;
  readonly reactions: ReadonlyArray<string>;
}

const votingRow = (voteId: string, type: VoteType): Row => {
  const results = button(`result_${voteId}`, "Results", ButtonStyle.Secondary, { disabled: true });
  return type === "wouldyourather"
    ? row(
        results,
        emojiButton(`voting_${voteId}_${type}_0`, "1️⃣", ButtonStyle.Primary),
        emojiButton(`voting_${voteId}_${type}_1`, "2️⃣", ButtonStyle.Primary),
      )
    : row(
        results,
        button(`voting_${voteId}_${type}_0`, "✅", ButtonStyle.Primary),
        button(`voting_${voteId}_${type}_1`, "❌", ButtonStyle.Primary),
      );
};

const gameRows = Effect.fnUntraced(function* (context: AnyContext, game: QuestionGameId, question: string) {
  const { guild, interaction, premium } = context;
  const { replayId, style } = QUESTION_GAMES[game];
  const disabled = guild !== null && !guild.replayEnabled;
  const promo = yield* promoButton(premium);

  if (style === "truthOrDare") {
    return [
      row(
        button("truth", "Truth", ButtonStyle.Success, { disabled }),
        button("dare", "Dare", ButtonStyle.Danger, { disabled }),
        button("random", "Random", ButtonStyle.Primary, { disabled }),
      ),
      ...(promo.length === 0 ? [] : [row(...promo)]),
    ];
  }

  const replayRow = row(
    ...promo,
    button(replayId, "New Question", ButtonStyle.Primary, { emoji: EMOJIS.replay, disabled }),
  );
  if (style === "replay") return [replayRow];

  const type: VoteType = game === "neverhaveiever" ? "neverhaveiever" : "wouldyourather";
  const voteId = crypto.randomUUID();
  yield* (yield* Votes).create({
    id: voteId,
    guildId: guild?.guildId ?? null,
    channelId: channelIdOf(interaction),
    type,
    question,
  });
  return [votingRow(voteId, type), replayRow];
});

export const questionMessage = Effect.fn("questionMessage")(function* (
  context: AnyContext,
  game: QuestionGameId,
) {
  const { guild, interaction, language, premium, user } = context;
  const type = game === "random" ? ((yield* Random.nextBoolean) ? "truth" : "dare") : game;
  const mode = yield* channelMode(guild, channelIdOf(interaction));
  const drawn = yield* drawQuestion({ type, guild, language, mode, avoidRepeats: premium });
  if (drawn === null) return null;

  if (guild?.classicMode) {
    return {
      body: {
        content: drawn.formatted === `**${drawn.question}**` ? drawn.question : drawn.formatted,
        allowed_mentions: { parse: [] },
      },
      reactions: CLASSIC_REACTIONS[game] ?? [],
    } satisfies QuestionMessage;
  }

  return {
    body: gameMessage({
      description: drawn.formatted,
      footer: {
        text: `Requested by ${user.username} | Type: ${QUESTION_GAMES[game].label} | ID: ${drawn.id}`,
        icon: avatarUrl(user),
      },
      rows: yield* gameRows(context, game, drawn.question),
    }),
    reactions: [],
  } satisfies QuestionMessage;
});
