import { Guilds } from "@would-you/database";
import { QuestionMode } from "@would-you/domain";
import { Effect, Schema } from "effect";
import type { Command } from "../types/handler.ts";
import { commandData, subcommand } from "../utils/command-data.ts";
import { panel, v2 } from "../utils/components.ts";
import { subcommandOf } from "../utils/interactions.ts";
import { deferUpdate, reply } from "../utils/replies.ts";

const isMode = Schema.is(QuestionMode);

const DESCRIPTIONS = {
  regular: "wyType.embed.descDef",
  mixed: "wyType.embed.descBoth",
  custom: "wyType.embed.descCust",
} as const satisfies Record<QuestionMode, string>;

export const questionModeCommand: Command = {
  access: "settings",
  data: commandData("type", "Changes the kind of questions you get", {
    localizations: {
      de: "Ändert den Typ der Nachrichten, die verwendet werden",
      "es-ES": "Cambia el tipo de mensajes que se utilizarán",
      fr: "Modifie le type de messages qui seront utilisés",
      it: "Cambia il tipo di messaggi da utilizzare",
    },
    options: [
      subcommand("regular", "This changes it to use only default messages"),
      subcommand("mixed", "This changes it to use both custom & default messages"),
      subcommand("custom", "This changes it to use only custom messages"),
    ],
  }),
  run: Effect.fn("commands.type")(function* ({ guild, interaction, t }) {
    const questionMode = subcommandOf(interaction);
    if (!isMode(questionMode)) return deferUpdate();
    yield* (yield* Guilds).update(guild.guildId, { questionMode });
    return reply(
      v2(
        panel({
          title: t("wyType.embed.title"),
          description: t(DESCRIPTIONS[questionMode]),
          footer: t("Settings.embed.footer"),
        }),
        { ephemeral: true },
      ),
    );
  }),
};
