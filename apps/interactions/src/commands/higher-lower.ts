import { Effect } from "effect";
import { startGame } from "../components/higher-lower.ts";
import type { Command } from "../types/handler.ts";
import { commandData } from "../utils/command-data.ts";
import { deferReply } from "../utils/replies.ts";

export const higherLowerCommand: Command = {
  data: commandData("higherlower", "Starts a game of 'Higher or Lower'", {
    everywhere: true,
    localizations: {
      de: "Startet eine Runde „Höher oder niedriger“",
      "es-ES": "Empieza una partida de Mayor o menor",
      fr: "Lance une partie de Plus ou moins",
      it: "Avvia una partita a Più o meno",
    },
  }),
  access: "anyone",
  cooldown: true,
  run: (context) => Effect.succeed(deferReply(false, startGame(context, "reply"))),
};
