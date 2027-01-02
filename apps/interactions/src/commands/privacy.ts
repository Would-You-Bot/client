import { Users } from "@would-you/database";
import { Effect } from "effect";
import { privacyPanel } from "../cards/privacy.ts";
import type { Command } from "../types/handler.ts";
import { commandData } from "../utils/command-data.ts";
import { v2 } from "../utils/components.ts";
import { reply } from "../utils/replies.ts";

export const privacyCommand: Command = {
  access: "anyone",
  data: commandData("privacy", "Changes your privacy settings", {
    everywhere: true,
    localizations: {
      de: "Ändert deine Datenschutzeinstellungen",
      "es-ES": "Cambia tu configuración de privacidad",
      fr: "Modifie vos paramètres de confidentialité",
      it: "Modifica le impostazioni sulla privacy",
    },
  }),
  run: Effect.fn("commands.privacy")(function* ({ t, user }) {
    const settings = yield* (yield* Users).find(user.id);
    return reply(v2(privacyPanel(t, settings?.votePrivacy ?? false), { ephemeral: true }));
  }),
};
