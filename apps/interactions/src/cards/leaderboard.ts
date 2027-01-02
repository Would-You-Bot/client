import type { Translator } from "@would-you/content";
import { Users } from "@would-you/database";
import { ButtonStyle } from "discord-api-types/v10";
import { Effect } from "effect";
import type { GameCard } from "../types/game-card.ts";
import { button, row } from "../utils/components.ts";
import { clampPage, isAtEdge, PAGE_ACTIONS, PAGE_EMOJIS } from "../utils/paging.ts";

const PAGE_SIZE = 10;

interface LeaderboardRequest {
  readonly guildId: string | null;
  readonly userId: string;
  readonly page: number;
}

export const leaderboardCard = Effect.fn("leaderboardCard")(function* (
  t: Translator,
  { guildId, page, userId }: LeaderboardRequest,
) {
  const users = yield* Users;
  const { total } = yield* users.leaderboard(guildId, { limit: 0, offset: 0 });
  if (total === 0) return null;

  const pageCount = Math.ceil(total / PAGE_SIZE);
  const index = clampPage(page, pageCount);
  const { rows } = yield* users.leaderboard(guildId, { limit: PAGE_SIZE, offset: index * PAGE_SIZE });
  const scope = guildId === null ? "global" : "local";

  return {
    title: t(guildId === null ? "Leaderboard.global" : "Leaderboard.guild"),
    description: rows
      .map(
        ({ rank, score, userId, votePrivacy }) =>
          `${rank}․ ${votePrivacy ? t("Voting.Results.anonymous") : `<@${userId}>`} • **${score}** ${t("Leaderboard.points")}`,
      )
      .join("\n"),
    footer: { text: `Would You | ${t("Voting.Results.page", { current: index + 1, total: pageCount })}` },
    rows:
      pageCount === 1
        ? []
        : [
            row(
              ...PAGE_ACTIONS.map((action) =>
                button(
                  `leaderboard_${action}_${scope}_${userId}_${index}`,
                  t(`Voting.Results.${action}`),
                  ButtonStyle.Secondary,
                  { emoji: PAGE_EMOJIS[action], disabled: isAtEdge(action, index, pageCount) },
                ),
              ),
            ),
          ],
  } satisfies GameCard;
});
