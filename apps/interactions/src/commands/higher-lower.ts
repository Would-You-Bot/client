import { Effect } from "effect";
import { IntroCard } from "../cards/games/higher-lower-card.ts";
import { startGame } from "../components/higher-lower.ts";
import type { Command } from "../types/handler.ts";
import { cardFormat } from "../utils/card-format.ts";
import { commandData } from "../utils/command-data.ts";
import { reply } from "../utils/replies.ts";

export const higherLowerCommand: Command = {
  data: commandData("higherlower", "Starts a game of 'Higher or Lower'", {
    everywhere: true,
    localizations: {
      de: "Starte das Higher or Lower spiel",
      "es-ES": "Iniciar el juego Higher or Lower",
      fr: "Démarrer le jeu Higher or Lower",
      it: "Avvia il gioco Higher or Lower",
    },
  }),
  access: "anyone",
  cooldown: true,
  run: (context) =>
    Effect.succeed(
      reply(
        new IntroCard(context).toMessage({ format: cardFormat(context.guild) }),
        startGame(context, "reply"),
      ),
    ),
};
