import { Guilds, Users } from "@would-you/database";
import { Language } from "@would-you/domain";
import { Effect, Schema } from "effect";
import { permissionPanel } from "../cards/settings/layout.ts";
import type { Command } from "../types/handler.ts";
import { choiceOption, commandData } from "../utils/command-data.ts";
import { panel, v2 } from "../utils/components.ts";
import { canManage, stringOption } from "../utils/interactions.ts";
import { deferUpdate, reply, replyNotice } from "../utils/replies.ts";

const isLanguage = Schema.is(Language);

const LANGUAGE_CHANGED: Readonly<Record<Language, { readonly title: string; readonly description: string }>> =
  {
    de_DE: { title: "Sprache geändert!", description: "Deutsch wurde als neue Sprache ausgewählt!" },
    en_EN: { title: "Language changed!", description: "English has been selected as the new language!" },
    es_ES: { title: "¡Idioma cambiado!", description: "¡Has seleccionado el español como nuevo idioma!" },
    fr_FR: { title: "Langue changée!", description: "Français a été sélectionné comme nouvelle langue!" },
    it_IT: { title: "Lingua cambiata!", description: "Italiano è stato selezionato come nuova lingua!" },
  };

export const languageCommand: Command = {
  access: "anyone",
  data: commandData("language", "Changes the language for your server", {
    everywhere: true,
    localizations: {
      de: "Ändere die Sprache für den aktuellen Server",
      "es-ES": "Cambiar el idioma del bot en el servidor",
      fr: "Changer la langue du serveur actuel",
      it: "Cambia la lingua per il server attuale",
    },
    options: [
      choiceOption("type", "What you want to change the language for.", [
        { name: "User", value: "user" },
        { name: "Server", value: "server" },
      ]),
      choiceOption("language", "The language you want to use.", [
        { name: "🇩🇪 Deutsch", value: "de_DE" },
        { name: "🇺🇸 English", value: "en_EN" },
        { name: "🇪🇸 Español", value: "es_ES" },
        { name: "🇫🇷 Français", value: "fr_FR" },
        { name: "🇮🇹 Italiano", value: "it_IT" },
      ]),
    ],
  }),
  run: Effect.fn("commands.language")(function* ({ guild, interaction, t, user }) {
    const language = stringOption(interaction, "language");
    if (!isLanguage(language)) return deferUpdate();

    if (stringOption(interaction, "type") === "user") {
      if (guild !== null) {
        return replyNotice("You can only change the language for your user in direct messages!", "warning");
      }
      yield* (yield* Users).setLanguage(user.id, language);
    } else {
      if (guild === null) {
        return replyNotice("You can only change the language for the server in a server!", "warning");
      }
      if (!canManage(interaction, guild)) return reply(v2(permissionPanel(t, guild), { ephemeral: true }));
      yield* (yield* Guilds).update(guild.guildId, { language });
    }
    return reply(v2(panel({ ...LANGUAGE_CHANGED[language], footer: "Would You" }), { ephemeral: true }));
  }),
};
