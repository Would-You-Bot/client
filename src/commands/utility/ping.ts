import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageActionRowComponentBuilder,
  SlashCommandBuilder,
} from "discord.js";
import type { ChatInputCommand } from "../../interfaces";
import { Colors, panel, v2 } from "../../util/Components";

const command: ChatInputCommand = {
  requireGuild: true,
  cooldown: true,
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Checks how fast the bot responds")
    .setContexts([0])
    .setIntegrationTypes([0])
    .setDescriptionLocalizations({
      de: "Zeigt den Ping des Clients an",
      "es-ES": "Muestra el ping del cliente",
      fr: "Affiche le ping du client",
      it: "Mostra il ping del client",
    }),

  execute: async (interaction, client, guildDb) => {
    const t = (key: string) =>
      client.translation.get(guildDb?.language, key);

    const description = [
      `**${t("Ping.embed.client")}**\n> **${Math.abs(Date.now() - interaction.createdTimestamp)}**ms`,
      `**${t("Ping.embed.api")}**\n> **${Math.round(client.ws.ping)}**ms`,
    ].join("\n\n");

    const row = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel(t("Ping.button.title"))
        .setStyle(ButtonStyle.Link)
        .setEmoji("💻")
        .setURL("https://discordstatus.com/"),
    );

    const card = panel({
      title: t("Ping.embed.title"),
      description,
      color: Colors.brand,
      footer: t("Ping.embed.footer"),
      timestamp: true,
      rows: [row],
    });

    await interaction.reply(v2(card, true));
  },
};

export default command;
