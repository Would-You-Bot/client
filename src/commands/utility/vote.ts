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
    .setName("vote")
    .setDescription("Displays the link to vote for the bot")
    .setContexts([0])
    .setIntegrationTypes([0])
    .setDescriptionLocalizations({
      de: "Zeigt den Link zum Abstimmen für den Bot an",
      "es-ES": "Muestra el enlace para votar por el bot",
      fr: "Affiche le lien pour voter pour le bot",
      it: "Mostra il link per votare per il bot",
    }),

  execute: async (interaction, client, guildDb) => {
    const { topgg } = client.config.emojis.vote;

    const row = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel(
          client.translation.get(guildDb?.language, "Vote.button.label"),
        )
        .setStyle(ButtonStyle.Link)
        .setEmoji(topgg)
        .setURL("https://top.gg/bot/981649513427111957/vote/"),
    );

    const card = panel({
      title: client.translation.get(guildDb?.language, "Vote.embed.name"),
      description: client.translation.get(
        guildDb?.language,
        "Vote.embed.description",
      ),
      color: Colors.pink,
      rows: [row],
    });

    await interaction.reply(v2(card, true));
  },
};

export default command;
