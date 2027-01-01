import { SlashCommandBuilder } from "discord.js";
import type { ChatInputCommand } from "../../interfaces";
import { collapsible, Colors, panel, text, v2 } from "../../util/Components";

const command: ChatInputCommand = {
  requireGuild: true,
  cooldown: true,
  data: new SlashCommandBuilder()
    .setName("guide")
    .setDescription("Shows you how to use the bot")
    .setContexts([0])
    .setIntegrationTypes([0])
    .setDescriptionLocalizations({
      de: "Anleitung, um den Bot zu verwenden und die Aktivität zu erhöhen",
      "es-ES": "Guía para usar el bot y aumentar la actividad",
      fr: "Un guide simple sur la façon d'utiliser le bot pour augmenter l'activité",
      it: "Guida su come utilizzare il bot e aumentare l'attività",
    }),

  execute: async (interaction, client, guildDb) => {
    const t = (key: string) =>
      client.translation.get(guildDb?.language, key);

    const children = [
      collapsible([
        {
          label: t("Guide.embed.name1"),
          description: t("Guide.embed.value1").slice(0, 100),
          expanded: true,
          children: [text(t("Guide.embed.value1"))],
        },
        {
          label: t("Guide.embed.name2"),
          description: t("Guide.embed.value2").slice(0, 100),
          children: [text(t("Guide.embed.value2"))],
        },
        {
          label: t("Guide.embed.name3"),
          description: t("Guide.embed.value3").slice(0, 100),
          children: [text(t("Guide.embed.value3"))],
        },
      ]),
    ];

    const card = panel({
      title: t("Guide.embed.title"),
      description: t("Guide.embed.description"),
      color: Colors.brand,
      image: "https://i.imgur.com/nA0yA0V.png",
      footer: t("Guide.embed.footer"),
      timestamp: true,
      children,
    });

    await interaction.reply(v2(card));
  },
};

export default command;
