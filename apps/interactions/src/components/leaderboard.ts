import { Effect } from "effect";
import { formatOf } from "../cards/games/game-card.ts";
import { leaderboardCard } from "../cards/games/leaderboard-card.ts";
import type { ComponentHandler } from "../types/handler.ts";
import { isPageAction, targetPage } from "../utils/paging.ts";
import { deferUpdate, reply, replyNotice, update } from "../utils/replies.ts";

export const leaderboardButton: ComponentHandler = {
  id: "leaderboard_",
  prefix: true,
  access: "anyone",
  run: Effect.fn("components.leaderboard")(function* ({ guild, interaction, t, user }, argument) {
    const [action, scope, ownerId, page] = argument.split("_");
    if (!isPageAction(action)) return deferUpdate();
    const card = yield* leaderboardCard(t, {
      guildId: scope === "local" ? (guild?.guildId ?? null) : null,
      userId: user.id,
      page: targetPage(action, Number(page) || 0),
    });
    if (card === null) return replyNotice(t("Leaderboard.none"));
    return ownerId === user.id
      ? update(card.toUpdateOf(interaction.message))
      : reply(card.toMessage({ ephemeral: true, format: formatOf(interaction.message) }));
  }),
};
