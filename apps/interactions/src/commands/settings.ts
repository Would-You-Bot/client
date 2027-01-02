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
      de: "Ändere Einstellungen bezüglich des Cooldowns",
      "es-ES": "Cambiar la configuración del tiempo de espera",
      fr: "Modifier les paramètres de temps d'attente",
      it: "Cambia le impostazioni relative al tempo di attesa",
    },
  },
  {
    name: "qotd",
    page: "daily",
    description: "Change settings regarding the QOTD system",
    localizations: {
      de: "Ändere Einstellungen bezüglich des QOTD-Systems",
      "es-ES": "Cambiar la configuración del sistema de Pregunta del día",
      fr: "Modifier les paramètres du système QOTD",
      it: "Cambia le impostazioni relative al sistema QOTD",
    },
  },
  {
    name: "welcome",
    page: "welcome",
    description: "Change settings regarding welcome messages",
    localizations: {
      de: "Ändere Einstellungen bezüglich der Willkommensnachrichten",
      "es-ES": "Cambiar la configuración de los mensajes de bienvenida",
      fr: "Modifier les paramètres des messages de bienvenue",
      it: "Cambia le impostazioni relative ai messaggi di benvenuto",
    },
  },
  {
    name: "utility",
    page: "utility",
    description: "Change useful utility settings",
    localizations: {
      de: "Ändere nützliche Einstellungen",
      "es-ES": "Cambiar la configuración de utilidad útil",
      fr: "Modifier les paramètres d'utilité utile",
      it: "Cambia le impostazioni utility utili",
    },
  },
  {
    name: "question-types",
    page: "questions",
    description: "Change settings regarding question types",
    localizations: {
      de: "Ändere Einstellungen bezüglich der Fragetypen",
      "es-ES": "Cambiar la configuración de los tipos de preguntas",
      fr: "Modifier les paramètres concernant les types de questions",
      it: "Cambia le impostazioni relative ai tipi di domande",
    },
  },
];

export const settingsCommand: Command = {
  access: "settings",
  data: commandData("settings", "Change various settings throughout the bot", {
    localizations: {
      de: "Ändere Einstellungen für täglichen Nachrichten und Willkommensnachrichten.",
      "es-ES": "Cambiar la configuración de los mensajes diarios y las bienvenidas",
      fr: "Modifier les paramètres des messages quotidiens et des messages de bienvenue",
      it: "Cambia le impostazioni dei messaggi giornalieri e di benvenuto",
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
