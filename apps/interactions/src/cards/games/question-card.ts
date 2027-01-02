import type { Translator } from "@would-you/content";
import { Votes } from "@would-you/database";
import type { VoteType } from "@would-you/domain";
import { type APIUser, ButtonStyle } from "discord-api-types/v10";
import { Effect, Random } from "effect";
import { MEMBER_VOTE_ID } from "../../constants/member-votes.ts";
import {
  CLASSIC_REACTIONS,
  GAME_TITLES,
  QUESTION_GAMES,
  QUESTION_TITLES,
  type QuestionGameId,
  SPLIT_REACTIONS,
} from "../../constants/questions.ts";
import type { AnyContext } from "../../types/handler.ts";
import type { MessageBody } from "../../types/message.ts";
import { cardFormat } from "../../utils/card-format.ts";
import { button, emojiButton, type Row, row, userSelect } from "../../utils/components.ts";
import { avatarUrl } from "../../utils/images.ts";
import { channelIdOf } from "../../utils/interactions.ts";
import { questionPlace } from "../../utils/question-place.ts";
import { channelMode, type DrawnQuestion, drawQuestion } from "../../utils/questions.ts";
import { recordQuestion } from "../../utils/record-question.ts";
import { replayButton, replaysDisabled } from "../../utils/replay-button.ts";
import { promoButton } from "../promo.ts";
import { GameCard } from "./game-card.ts";

export interface QuestionMessage {
  readonly id: string;
  readonly body: MessageBody;
  readonly reactions: ReadonlyArray<string>;
}

const resultsButton = (voteId: string) =>
  button(`result_${voteId}`, "Results", ButtonStyle.Secondary, { disabled: true });

const memberRow = (t: Translator, voteId: string): Row =>
  row(userSelect(`${MEMBER_VOTE_ID}${voteId}`, t("Voting.Member.placeholder")));

const votingRow = (voteId: string, type: VoteType): Row => {
  const results = resultsButton(voteId);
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

const gameRows = Effect.fnUntraced(function* (
  context: AnyContext,
  game: QuestionGameId,
  question: string,
  voteId: string,
) {
  const { guild, interaction, premium, t } = context;
  const { replayId, style } = QUESTION_GAMES[game];
  const classic = guild?.messageStyle === "classic";
  if (classic && style !== "memberVote") return [];

  const createVote = (type: VoteType) =>
    Effect.flatMap(Votes, ({ create }) =>
      create({
        id: voteId,
        guildId: guild?.guildId ?? null,
        channelId: channelIdOf(interaction),
        type,
        question,
      }),
    );
  if (classic) {
    yield* createVote("mostlikelyto");
    return [memberRow(t, voteId), row(resultsButton(voteId))];
  }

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

  const replay = replayButton(guild, replayId, "New Question");
  const replayRow = row(...promo, replay);
  if (style === "replay") return [replayRow];
  if (style === "memberVote") {
    yield* createVote("mostlikelyto");
    return [memberRow(t, voteId), row(resultsButton(voteId), ...promo, replay)];
  }

  const type = game === "neverhaveiever" ? "neverhaveiever" : "wouldyourather";
  yield* createVote(type);
  return [votingRow(voteId, type), replayRow];
});

class QuestionCard extends GameCard {
  constructor(user: APIUser, game: QuestionGameId, question: DrawnQuestion, rows: ReadonlyArray<Row>) {
    super({
      description: question.formatted,
      card: { title: QUESTION_TITLES[question.type], thumbnail: avatarUrl(user) },
      footer: {
        text: `Requested by ${user.username} | Type: ${GAME_TITLES[game]} | ID: ${question.id}`,
        icon: avatarUrl(user),
      },
      rows,
    });
  }
}

const classicReactions = ({ split, type }: DrawnQuestion): ReadonlyArray<string> =>
  split === null ? (CLASSIC_REACTIONS[type] ?? []) : SPLIT_REACTIONS;

export const questionMessage = Effect.fn("questionMessage")(function* (
  context: AnyContext,
  game: QuestionGameId,
) {
  const { guild, interaction, language, premium, user } = context;
  const type = game === "random" ? ((yield* Random.nextBoolean) ? "truth" : "dare") : game;
  const mode = yield* channelMode(guild, channelIdOf(interaction));
  const drawn = yield* drawQuestion({ type, guild, language, mode, avoidRepeats: premium });
  if (drawn === null) return null;

  const classic = guild?.messageStyle === "classic";
  const id = crypto.randomUUID();
  const [rows] = yield* Effect.all(
    [
      gameRows(context, game, drawn.question, id),
      recordQuestion(drawn, {
        id,
        place: questionPlace(guild, interaction),
        guildId: guild?.guildId ?? null,
      }),
    ],
    { concurrency: 2 },
  );
  return {
    id,
    body: new QuestionCard(user, game, drawn, rows).toMessage({ format: cardFormat(guild) }),
    reactions: classic ? classicReactions(drawn) : [],
  } satisfies QuestionMessage;
});
