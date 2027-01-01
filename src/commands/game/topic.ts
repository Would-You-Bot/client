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
    .setName("topic")
    .setDescription("Gives you a random topic to talk about")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Gibt dir ein zufälliges Thema, über das du sprechen kannst",
      "es-ES": "Te da un tema aleatorio sobre el que hablar",
      fr: "Vous donne un sujet aléatoire sur lequel parler",
      it: "Ti dà un argomento casuale su cui parlare",
    }),

  execute: async (interaction, client, guildDb) => {
    const premium = await client.premium.check(interaction?.guildId);
    const TOPIC = await getQuestionsByType(
      interaction.channelId,
      "topic",
      guildDb,
      guildDb?.language ??
        (await client.database.getUser(interaction.user.id))?.language ??
        "en_EN",
      premium.result,
    );

    const mainRow = new ActionRowBuilder<MessageActionRowComponentBuilder>();
    const promo = promoButton(
      premium.result,
      Math.round(Math.random() * 15),
    );
    if (promo) mainRow.addComponents(promo);

    mainRow.addComponents([
      new ButtonBuilder()
        .setLabel("New Question")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(guildDb?.replay != null ? !guildDb.replay : false)
        .setEmoji("1073954835533156402")
        .setCustomId("topic"),
    ]);

    if (guildDb?.classicMode) {
      const response = await interaction.reply({
        ...v2(gameCard(interaction, TOPIC.id, TOPIC.question, "topic")),
        withResponse: true,
      });
      const msg = response.resource?.message;
      if (msg) {
        await msg.react("🅰");
        await msg.react("🇧");
      }
      return;
    }

    await interaction.reply(
      v2(gameCard(interaction, TOPIC.id, TOPIC.question, "topic", [mainRow])),
    );
  },
};

export default command;
