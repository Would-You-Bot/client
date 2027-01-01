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
    .setName("neverhaveiever")
    .setDescription("Gives you a 'Never Have I Ever' question")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Bekomme eine nie habe ich jemals Nachricht",
      "es-ES": "Consigue un mensaje Nunca he tenido",
      fr: "Afficher une question que je n'ai jamais posée",
      it: "Ottieni un messaggio che non ho mai avuto",
    }),

  execute: async (interaction, client, guildDb) => {
    const premium = await client.premium.check(interaction?.guildId);
    const NHIE = await getQuestionsByType(
      interaction.channelId,
      "neverhaveiever",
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
        .setEmoji("1073954835533156402")
        .setCustomId("neverhaveiever"),
    ]);

    const time = 60_000;
    const three_minutes = 3 * 60 * 1e3;

    const { row, id } = await client.voting.generateVoting(
      interaction.guildId as string,
      interaction.channelId,
      time < three_minutes
        ? new Date(0)
        : new Date(~~((Date.now() + time) / 1000)),
      "neverhaveiever",
      NHIE.question,
    );

    if (guildDb?.classicMode) {
      const response = await interaction.reply({
        ...v2(gameCard(interaction, NHIE.id, NHIE.question, "neverhaveiever")),
        withResponse: true,
      });
      const msg = response.resource?.message;
      if (msg) {
        await msg.react("✅");
        await msg.react("❌");
      }
      return;
    }

    await interaction.reply(
      v2(
        gameCard(interaction, NHIE.id, NHIE.question, "neverhaveiever", [
          row,
          mainRow,
        ]),
      ),
    );
  },
};

export default command;
