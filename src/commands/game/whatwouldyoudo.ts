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
    .setName("whatwouldyoudo")
    .setDescription("Gives you a 'What Would You Do' question")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Was würdest du in dieser Situation tun",
      "es-ES": "¿Qué harías en esta situación?",
      fr: "Que feriez-vous dans cette situation",
      it: "Cosa faresti in questa situazione",
    }),

  execute: async (interaction, client, guildDb) => {
    const premium = await client.premium.check(interaction?.guildId);
    const WWYD = await getQuestionsByType(
      interaction.channelId,
      "whatwouldyoudo",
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
      new ButtonBuilder()
        .setLabel("New Question")
        .setStyle(ButtonStyle.Primary)
        .setEmoji("1073954835533156402")
        .setDisabled(guildDb?.replay != null ? !guildDb.replay : false)
        .setCustomId("wwyd"),
    ]);

    const card = guildDb?.classicMode
      ? gameCard(interaction, WWYD.id, WWYD.question, "wwyd")
      : gameCard(interaction, WWYD.id, WWYD.question, "wwyd", [row]);

    await interaction.reply(v2(card));
  },
};

export default command;
