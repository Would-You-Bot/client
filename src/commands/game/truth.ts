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
    .setName("truth")
    .setDescription("Gives you a random truth question to answer")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Postet eine zufällige Wahrheitsfrage, die du beantworten musst",
      "es-ES": "Publica una pregunta de verdad aleatoria que debes responder",
      fr: "Publie une question de vérité aléatoire que vous devez répondre",
      it: "Pubblica una domanda di verità casuale che devi rispondere",
    }),

  execute: async (interaction, client, guildDb) => {
    const premium = await client.premium.check(interaction?.guildId);
    const TRUTH = await getQuestionsByType(
      interaction.channelId,
      "truth",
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
      ? gameCard(interaction, TRUTH.id, TRUTH.question, "truth")
      : gameCard(interaction, TRUTH.id, TRUTH.question, "truth", [row]);

    await interaction.reply(v2(card));
  },
};

export default command;
