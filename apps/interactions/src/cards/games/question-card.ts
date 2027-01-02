import { Votes } from "@would-you/database";
import type { VoteType } from "@would-you/domain";
import { type APIUser, ButtonStyle } from "discord-api-types/v10";
import { Effect, Random } from "effect";
import {
  CLASSIC_REACTIONS,
  QUESTION_GAMES,
  QUESTION_TITLES,
  type QuestionGameId,
} from "../../constants/questions.ts";
import type { AnyContext } from "../../types/handler.ts";
import type { MessageBody } from "../../types/message.ts";
import { cardFormat } from "../../utils/card-format.ts";
import { button, emojiButton, type Row, row } from "../../utils/components.ts";
import { avatarUrl } from "../../utils/images.ts";
import { channelIdOf } from "../../utils/interactions.ts";
import { channelMode, type DrawnQuestion, drawQuestion } from "../../utils/questions.ts";
import { replayButton, replaysDisabled } from "../../utils/replay-button.ts";
import { promoButton } from "../promo.ts";
import { GameCard } from "./game-card.ts";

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
  const disabled = replaysDisabled(guild);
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

  const replayRow = row(...promo, replayButton(guild, replayId, "New Question"));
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

class QuestionCard extends GameCard {
  constructor(user: APIUser, game: QuestionGameId, question: DrawnQuestion, rows: ReadonlyArray<Row>) {
    super({
      description: question.formatted,
      card: { title: QUESTION_TITLES[question.type], thumbnail: avatarUrl(user) },
      footer: {
        text: `Requested by ${user.username} | Type: ${QUESTION_GAMES[game].label} | ID: ${question.id}`,
        icon: avatarUrl(user),
      },
      rows,
    });
  }
}

export const questionMessage = Effect.fn("questionMessage")(function* (
  context: AnyContext,
  game: QuestionGameId,
) {
  const { guild, interaction, language, premium, user } = context;
  const type = game === "random" ? ((yield* Random.nextBoolean) ? "truth" : "dare") : game;
  const mode = yield* channelMode(guild, channelIdOf(interaction));
  const drawn = yield* drawQuestion({ type, guild, language, mode, avoidRepeats: premium });
  if (drawn === null) return null;

  if (guild?.messageStyle === "classic") {
    return {
      body: {
        content: drawn.formatted === `**${drawn.question}**` ? drawn.question : drawn.formatted,
        allowed_mentions: { parse: [] },
      },
      reactions: CLASSIC_REACTIONS[game] ?? [],
    } satisfies QuestionMessage;
  }

  return {
    body: new QuestionCard(user, game, drawn, yield* gameRows(context, game, drawn.question)).toMessage({
      format: cardFormat(guild),
    }),
    reactions: [],
  } satisfies QuestionMessage;
});
