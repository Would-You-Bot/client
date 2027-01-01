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
import { formatRatherQuestion } from "../../util/Functions/ratherFormat";

const command: ChatInputCommand = {
  requireGuild: true,
  cooldown: true,
  data: new SlashCommandBuilder()
    .setName("wouldyourather")
    .setDescription("Gives you a 'Would You Rather' question")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Erhalte eine Würdest du eher Frage",
      "es-ES": "Obtiene une pregunta ¿Qué prefieres?",
      fr: "Obtenez une question préférez-vous",
      it: "Ottieni una domanda Preferiresti",
    }),

  execute: async (interaction, client, guildDb) => {
    const premium = await client.premium.check(interaction?.guildId);
    const language =
      guildDb?.language ??
      (await client.database.getUser(interaction.user.id))?.language ??
      "en_EN";
    const WYR = await getQuestionsByType(
      interaction.channelId,
      "wouldyourather",
      guildDb,
      language,
      premium.result,
    );
    const splitQuestion = guildDb?.wyrSplit
      ? formatRatherQuestion(
          WYR.question,
          language,
          client.translation.get(language, "Rather.embed.uselessname2"),
        )
      : null;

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
        .setCustomId("wouldyourather"),
    ]);

    const time = 60_000;
    const three_minutes = 3 * 60 * 1e3;

    const { row, id } = await client.voting.generateVoting(
      interaction.guildId as string,
      interaction.channelId,
      time < three_minutes
        ? new Date(0)
        : new Date(~~((Date.now() + time) / 1000)),
      "wouldyourather",
      splitQuestion ?? WYR.question,
    );

    if (guildDb?.classicMode) {
      const response = await interaction.reply({
        ...v2(
          gameCard(
            interaction,
            WYR.id,
            WYR.question,
            "wyr",
            [],
            splitQuestion ?? undefined,
          ),
        ),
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
      v2(
        gameCard(
          interaction,
          WYR.id,
          WYR.question,
          "wyr",
          [row, mainRow],
          splitQuestion ?? undefined,
        ),
      ),
    );
  },
};

export default command;
