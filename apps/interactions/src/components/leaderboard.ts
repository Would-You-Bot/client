import { MessageFlags } from "discord-api-types/v10";
import { Effect } from "effect";
import { leaderboardCard } from "../cards/leaderboard.ts";
import type { ComponentHandler } from "../types/handler.ts";
import { gameMessage } from "../utils/game-message.ts";
import { isPageAction, targetPage } from "../utils/paging.ts";
import { deferUpdate, reply, replyNotice, update } from "../utils/replies.ts";

export const leaderboardButton: ComponentHandler = {
  id: "leaderboard_",
  prefix: true,
  access: "anyone",
  run: Effect.fn("components.leaderboard")(function* ({ guild, t, user }, argument) {
    const [action, scope, ownerId, page] = argument.split("_");
    if (!isPageAction(action)) return deferUpdate();
    const card = yield* leaderboardCard(t, {
      guildId: scope === "local" ? (guild?.guildId ?? null) : null,
      userId: user.id,
      page: targetPage(action, Number(page) || 0),
    });
    if (card === null) return replyNotice(t("Leaderboard.none"));
    return ownerId === user.id
      ? update(gameMessage(card))
      : reply({ ...gameMessage(card), flags: MessageFlags.Ephemeral });
  }),
};
