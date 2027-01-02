import { Effect } from "effect";
import { leaderboardCard } from "../cards/games/leaderboard-card.ts";
import type { Command } from "../types/handler.ts";
import { cardFormat } from "../utils/card-format.ts";
import { choiceOption, commandData } from "../utils/command-data.ts";
import { stringOption } from "../utils/interactions.ts";
import { reply, replyNotice } from "../utils/replies.ts";

export const leaderboardCommand: Command = {
  data: commandData("leaderboard", "Shows the top scores for a game", {
    everywhere: true,
    localizations: {
      de: "Zeigt die Bestenliste für ein Spiel an",
      "es-ES": "Muestra las mejores puntuaciones de un juego",
      fr: "Affiche les meilleurs scores d'un jeu",
      it: "Mostra i punteggi migliori di un gioco",
    },
    options: [
      choiceOption("game", "Which game do you want leaderboards from?", [
        { name: "Higher or Lower", value: "higherlower" },
      ]),
      choiceOption("for", "Pick what type of leaderboard you want to view", [
        { name: "Global", value: "global" },
        { name: "Local", value: "local" },
      ]),
    ],
  }),
  access: "anyone",
  run: Effect.fn("commands.leaderboard")(function* ({ guild, interaction, t, user }) {
    const local = stringOption(interaction, "for") === "local";
    if (local && guild === null) {
      return replyNotice(
        "If you would like to check a server's leaderboard, run this in a server you and the bot share!",
        "warning",
      );
    }
    const card = yield* leaderboardCard(t, {
      guildId: local ? (guild?.guildId ?? null) : null,
      userId: user.id,
      page: 0,
    });
    return card === null
      ? replyNotice(t("Leaderboard.none"))
      : reply(card.toMessage({ ephemeral: true, format: cardFormat(guild) }));
  }),
};
