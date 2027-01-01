import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageActionRowComponentBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { v4 as uuidv4 } from "uuid";
import type { ChatInputCommand } from "../../interfaces";
import { v2 } from "../../util/Components";
import HOR from "../../util/Classes/generateHOR";
import { higherLowerGameCard, higherLowerIntroCard } from "../../util/Defaults/Components/GameCards";
import { getHigherLower } from "../../util/Functions/jsonImport";
import { HigherlowerModel } from "../../util/Models/higherlowerModel";

const command: ChatInputCommand = {
  requireGuild: true,
  cooldown: true,
  data: new SlashCommandBuilder()
    .setName("higherlower")
    .setDescription("Starts a game of 'Higher or Lower'")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Starte das Higher or Lower spiel",
      "es-ES": "Iniciar el juego Higher or Lower",
      fr: "Démarrer le jeu Higher or Lower",
      it: "Avvia il gioco Higher or Lower",
    }),

  execute: async (interaction, client, guildDb) => {
    await interaction.deferReply();

    await interaction.editReply(v2(higherLowerIntroCard(interaction, client, guildDb)));

    const gameData = await getHigherLower();

    const random = Math.floor(Math.random() * gameData.length);
    let comperator = Math.floor(Math.random() * gameData.length);

    const regenerateComperator = () => {
      comperator = Math.floor(Math.random() * gameData.length);
      if (comperator === random) regenerateComperator();
    };
    if (comperator === random) regenerateComperator();

    const game = new HigherlowerModel({
      creator: interaction.user.id,
      created: new Date(),
      id: uuidv4(),
      guild: interaction.guild
        ? (interaction.guildId as string)
        : interaction.channelId,
      items: {
        current: gameData[random],
        history: [gameData[comperator]],
      },
      score: 0,
    });

    game.save();

    const gameImage = new HOR();
    gameImage.setGame(game);
    gameImage.setImages([
      `https://wouldyoubot.gg/cdn/higherlower/${game.items.history[game.items.history.length - 1].id}.png`,
      `https://wouldyoubot.gg/cdn/higherlower/${game.items.current.id}.png`,
    ]);

    gameImage.build(game.score).then(async (image) => {
      const guessRow =
        new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`higher_${game.id}`)
            .setLabel("Higher")
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId(`lower_${game.id}`)
            .setLabel("Lower")
            .setStyle(ButtonStyle.Danger),
        );

      interaction.editReply({
        ...v2(higherLowerGameCard(client, guildDb, interaction, game, [guessRow])),
        files: [
          new AttachmentBuilder(image)
            .setFile(image)
            .setName("game.png")
            .setSpoiler(false),
        ],
      });
    });
  },
};

export default command;
