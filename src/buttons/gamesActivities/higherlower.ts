import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageActionRowComponentBuilder,
  PermissionFlagsBits,
} from "discord.js";
import { v4 as uuidv4 } from "uuid";
import type { Button } from "../../interfaces";
import HOR from "../../util/Classes/generateHOR";
import { v2, notice } from "../../util/Components";
import {
  higherLowerGameCard,
  higherLowerIntroCard,
} from "../../util/Defaults/Components/GameCards";
import { getHigherLower } from "../../util/Functions/jsonImport";
import { HigherlowerModel } from "../../util/Models/higherlowerModel";

const button: Button = {
  name: "higherlower",
  cooldown: true,
  execute: async (interaction: any, client, guildDb) => {
    if (interaction.guild) {
      await interaction.message.edit(
        v2(higherLowerIntroCard(interaction, client, guildDb)),
      );
      if (interaction.channel.isThread()) {
        if (
          !interaction.channel
            ?.permissionsFor(interaction.user.id)
            .has(PermissionFlagsBits.SendMessagesInThreads)
        ) {
          await interaction.reply(
            v2(
              notice(
                "You don't have permission to use this button in this channel!",
                "danger",
              ),
              true,
            ),
          );
          return;
        }
      } else if (
        !interaction.channel
          ?.permissionsFor(interaction.user.id)
          .has(PermissionFlagsBits.SendMessages)
      ) {
        await interaction.reply(
          v2(
            notice(
              "You don't have permission to use this button in this channel!",
              "danger",
            ),
            true,
          ),
        );
        return;
      }
    }
    await interaction.deferReply();
    await interaction.editReply(
      v2(higherLowerIntroCard(interaction, client, guildDb)),
    );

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

    const image = await gameImage.build(game.score);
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

    await interaction.editReply({
      ...v2(higherLowerGameCard(client, guildDb, interaction, game, [guessRow])),
      files: [
        new AttachmentBuilder(image)
          .setFile(image)
          .setName("game.png")
          .setSpoiler(false),
      ],
    });
    return;
  },
};

export default button;
