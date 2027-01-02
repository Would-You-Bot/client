import { Effect } from "effect";
import { openForm } from "../components/two-truths.ts";
import type { Command } from "../types/handler.ts";
import { commandData } from "../utils/command-data.ts";

export const twoTruthsCommand: Command = {
  data: commandData("twotruths", "Starts a round of 'Two Truths and a Lie'", {
    withOthers: true,
    localizations: {
      de: "Startet eine Runde „Zwei Wahrheiten, eine Lüge“",
      "es-ES": "Empieza una ronda de Dos verdades y una mentira",
      fr: "Lance une partie de Deux vérités, un mensonge",
      it: "Avvia una partita a Due verità e una bugia",
    },
  }),
  access: "anyone",
  cooldown: true,
  run: (context) => Effect.succeed(openForm(context)),
};
