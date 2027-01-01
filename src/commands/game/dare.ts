import {
  ActionRowBuilder,
  ButtonBuilder,
  type MessageActionRowComponentBuilder,
  SlashCommandBuilder,
  ButtonStyle,
} from "discord.js";
import type { ChatInputCommand } from "../../interfaces";

import { v2 } from "../../util/Components";
import { gameCard, promoButton } from "../../util/Defaults/Components/GameCards";
import { getQuestionsByType } from "../../util/Functions/jsonImport";

const command: ChatInputCommand = {
  requireGuild: true,
  cooldown: true,
  data: new SlashCommandBuilder()
    .setName("dare")
    .setDescription("Gives you a random dare to answer")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Gibt dir eine zufällige pflicht Aufgabe, die du beantworten musst",
      "es-ES": "Publica un reto aleatorio que tienes que cumplir",
      fr: "Publie un défi aléatoire que tu dois relever",
      it: "Pubblica una sfida casuale che devi affrontare",
    }),

  execute: async (interaction, client, guildDb) => {
    const premium = await client.premium.check(interaction?.guildId);
    const DARE = await getQuestionsByType(
      interaction.channelId,
      "dare",
      guildDb,
      guildDb?.language ??
        (await client.database.getUser(interaction.user.id))?.language ??
        "en_EN",
      premium.result,
    );

    const row = new ActionRowBuilder<MessageActionRowComponentBuilder>();
    const promo = promoButton(
      premium.result,
      Math.round(Math.random() * 15),
    );
    if (promo) row.addComponents(promo);
    row.addComponents([
      new ButtonBuilder().setLabel("Truth").setStyle(ButtonStyle.Success).setCustomId("truth"),
      new ButtonBuilder().setLabel("Dare").setStyle(ButtonStyle.Danger).setCustomId("dare"),
      new ButtonBuilder().setLabel("Random").setStyle(ButtonStyle.Primary).setCustomId("random"),
    ]);

    const card = guildDb?.classicMode
      ? gameCard(interaction, DARE.id, DARE.question, "dare")
      : gameCard(interaction, DARE.id, DARE.question, "dare", [row]);

    await interaction.reply(v2(card));
  },
};

export default command;
