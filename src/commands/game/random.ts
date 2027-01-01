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
import { getRandomTod } from "../../util/Functions/jsonImport";

const command: ChatInputCommand = {
  requireGuild: true,
  cooldown: true,
  data: new SlashCommandBuilder()
    .setName("random")
    .setDescription("Gives you a random truth or dare question to answer")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Posted eine zufällig Wahrheits- oder Pflichtfrage, die du beantworten musst",
      "es-ES":
        "Publica una pregunta de verdad o reto aleatoria que debes responder",
      fr: "Publie une question de vérité ou de défi aléatoire que vous devez répondre",
      it: "Pubblica una domanda di verità o di sfida casuale che devi rispondere",
    }),

  execute: async (interaction, client, guildDb) => {
    const premium = await client.premium.check(interaction?.guildId);
    const RANDOM = await getRandomTod(
      interaction.channelId,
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
      ? gameCard(interaction, RANDOM.id, RANDOM.question, "random")
      : gameCard(interaction, RANDOM.id, RANDOM.question, "random", [row]);

    await interaction.reply(v2(card));
  },
};

export default command;
