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
    .setName("support")
    .setDescription("Gives you a link to get help")
    .setDMPermission(true)
    .setDescriptionLocalizations({
      de: "Link zu unserem Support Server",
      "es-ES": "Link para nuestro servidor de soporte",
      fr: "Lien vers notre serveur d'assistance",
      it: "Link al nostro server di supporto",
    }),

  execute: async (interaction, client, guildDb) => {
    const row = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel("Support Server")
        .setStyle(ButtonStyle.Link)
        .setEmoji("💻")
        .setURL("https://discord.gg/vMyXAxEznS"),
    );

    const card = panel({
      title: client.translation.get(guildDb?.language, "Support.embed.title"),
      description: client.translation.get(
        guildDb?.language,
        "Support.embed.description",
      ),
      color: Colors.danger,
      footer: client.translation.get(
        guildDb?.language,
        "Support.embed.footer",
      ),
      timestamp: true,
      rows: [row],
    });

    await interaction.reply(v2(card));
  },
};

export default command;
