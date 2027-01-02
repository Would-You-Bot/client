import { Effect } from "effect";
import { startGame } from "../components/higher-lower.ts";
import type { Command } from "../types/handler.ts";
import { commandData } from "../utils/command-data.ts";
import { deferReply } from "../utils/replies.ts";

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
  run: (context) => Effect.succeed(deferReply(false, startGame(context, "reply"))),
};
