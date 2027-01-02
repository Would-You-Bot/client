import { type Translator, translator } from "@would-you/content";
import {
  type Guild,
  TWO_TRUTHS_STATEMENTS,
  type TwoTruthsResult,
  type TwoTruthsRound,
} from "@would-you/domain";
import { ButtonStyle } from "discord-api-types/v10";
import { COLORS } from "../../constants/colors.ts";
import { GUESS_PREFIX, REVEAL_PREFIX, STATEMENT_EMOJIS, TWO_TRUTHS_ID } from "../../constants/two-truths.ts";
import type { GameCardContent } from "../../types/game-card.ts";
import type { ShownRound } from "../../types/two-truths.ts";
import { button, emojiButton, relativeTime, row } from "../../utils/components.ts";
import { avatarUrl } from "../../utils/images.ts";
import { replayButton } from "../../utils/replay-button.ts";
import { GameCard } from "./game-card.ts";

const mention = (userId: string) => `<@${userId}>`;

const authorDetails = (t: Translator, { author }: ShownRound): GameCardContent =>
  author === null
    ? {}
    : {
        card: { thumbnail: avatarUrl(author) },
        footer: { text: t("TwoTruths.writtenBy", { user: author.username }), icon: avatarUrl(author) },
      };

export class OpenRoundCard extends GameCard {
  constructor(round: TwoTruthsRound, shown: ShownRound, guessCount: number) {
    const t = translator(round.language);
    const user = mention(round.authorId);
    super({
      title: t("TwoTruths.title"),
      description: [
        t("TwoTruths.question", { user }),
        "",
        ...TWO_TRUTHS_STATEMENTS.map(
          (number) => `${STATEMENT_EMOJIS[number]} ${shown.statements[number - 1]}`,
        ),
        "",
        `-# ${t("TwoTruths.guesses", { count: guessCount })} • ${t("TwoTruths.timer", { user, time: relativeTime(round.revealsAt) })}`,
      ].join("\n"),
      ...authorDetails(t, shown),
      rows: [
        row(
          ...TWO_TRUTHS_STATEMENTS.map((number) =>
            emojiButton(
              `${GUESS_PREFIX}${round.id}_${number}`,
              STATEMENT_EMOJIS[number],
              ButtonStyle.Primary,
            ),
          ),
          button(`${REVEAL_PREFIX}${round.id}`, t("TwoTruths.reveal")),
        ),
      ],
    });
  }
}

const outcome = (
  t: Translator,
  { authorId, lie }: TwoTruthsRound,
  { guesses, winnerIds }: TwoTruthsResult,
): ReadonlyArray<string> => {
  const total = guesses.reduce((sum, count) => sum + count, 0);
  const right = guesses[lie - 1] ?? 0;
  if (total === 0) return [t("TwoTruths.nobody")];
  if (right === 0) return [t("TwoTruths.everyone", { user: mention(authorId) })];
  const unnamed = right - winnerIds.length;
  const users = [
    ...(winnerIds.length === 0 ? [] : [winnerIds.map(mention).join(", ")]),
    ...(unnamed === 0 ? [] : [winnerIds.length === 0 ? String(unnamed) : `+${unnamed}`]),
  ].join(" ");
  return [t("TwoTruths.right", { users }), t("TwoTruths.fooled", { count: total - right })];
};

export class RevealedRoundCard extends GameCard {
  constructor(round: TwoTruthsRound, shown: ShownRound, result: TwoTruthsResult, guild: Guild | null) {
    const t = translator(round.language);
    super({
      title: t("TwoTruths.title"),
      color: COLORS.success,
      description: [
        t("TwoTruths.answer", { number: round.lie }),
        "",
        ...TWO_TRUTHS_STATEMENTS.flatMap((number) => [
          `${STATEMENT_EMOJIS[number]} ${shown.statements[number - 1]}`,
          `-# ${number === round.lie ? `❌ ${t("TwoTruths.lie")}` : `✅ ${t("TwoTruths.true")}`} • ${t("TwoTruths.guesses", { count: result.guesses[number - 1] ?? 0 })}`,
        ]),
        "",
        ...outcome(t, round, result),
      ].join("\n"),
      ...authorDetails(t, shown),
      rows: [row(replayButton(guild, TWO_TRUTHS_ID, t("TwoTruths.mine")))],
    });
  }
}
