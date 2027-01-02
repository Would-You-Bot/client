import type { LocalizationMap } from "discord-api-types/v10";
import { Effect } from "effect";
import { settingsPage } from "../cards/settings/index.ts";
import type { Command } from "../types/handler.ts";
import type { SettingsPage } from "../types/settings.ts";
import { commandData, subcommand } from "../utils/command-data.ts";
import { v2 } from "../utils/components.ts";
import { subcommandOf } from "../utils/interactions.ts";
import { reply } from "../utils/replies.ts";

interface SettingsSubcommand {
  readonly name: string;
  readonly page: SettingsPage;
  readonly description: string;
  readonly localizations: LocalizationMap;
}

const SUBCOMMANDS: ReadonlyArray<SettingsSubcommand> = [
  {
    name: "cooldowns",
    page: "buttons",
    description: "Change settings regarding cooldowns",
    localizations: {
      de: "Ändert die Einstellungen für Cooldowns",
      "es-ES": "Cambia los ajustes de los tiempos de espera",
      fr: "Modifie les paramètres des temps d'attente",
      it: "Cambia le impostazioni dei tempi di attesa",
    },
  },
  {
    name: "qotd",
    page: "daily",
    description: "Change settings regarding the QOTD system",
    localizations: {
      de: "Ändert die Einstellungen für tägliche Nachrichten",
      "es-ES": "Cambia los ajustes de los mensajes diarios",
      fr: "Modifie les paramètres des messages quotidiens",
      it: "Cambia le impostazioni dei messaggi giornalieri",
    },
  },
  {
    name: "welcome",
    page: "welcome",
    description: "Change settings regarding welcome messages",
    localizations: {
      de: "Ändert die Einstellungen für Willkommensnachrichten",
      "es-ES": "Cambia los ajustes de los mensajes de bienvenida",
      fr: "Modifie les paramètres des messages de bienvenue",
      it: "Cambia le impostazioni dei messaggi di benvenuto",
    },
  },
  {
    name: "utility",
    page: "utility",
    description: "Change useful utility settings",
    localizations: {
      de: "Ändert sonstige nützliche Einstellungen",
      "es-ES": "Cambia los ajustes de utilidades",
      fr: "Modifie les paramètres utilitaires",
      it: "Cambia le impostazioni di utilità",
    },
  },
  {
    name: "question-types",
    page: "questions",
    description: "Change settings regarding question types",
    localizations: {
      de: "Ändert die Einstellungen für Fragetypen",
      "es-ES": "Cambia los ajustes de los tipos de preguntas",
      fr: "Modifie les paramètres des types de questions",
      it: "Cambia le impostazioni dei tipi di domande",
    },
  },
];

export const settingsCommand: Command = {
  access: "settings",
  data: commandData("settings", "Change various settings throughout the bot", {
    localizations: {
      de: "Ändert verschiedene Einstellungen des Bots",
      "es-ES": "Cambia varios ajustes del bot",
      fr: "Modifie les différents paramètres du bot",
      it: "Cambia varie impostazioni del bot",
    },
    options: SUBCOMMANDS.map(({ description, localizations, name }) =>
      subcommand(name, description, [], localizations),
    ),
  }),
  run: ({ guild, interaction, t }) => {
    const selected = SUBCOMMANDS.find(({ name }) => name === subcommandOf(interaction));
    return settingsPage(t, guild, selected?.page ?? "daily").pipe(
      Effect.map((panel) => reply(v2(panel, { ephemeral: true }))),
    );
  },
};
