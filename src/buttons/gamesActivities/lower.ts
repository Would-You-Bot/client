import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageActionRowComponentBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import {
  higherLowerGameCard,
  higherLowerLoseCard,
} from "../../util/Defaults/Components/GameCards";
import HOR from "../../util/Classes/generateHOR";
import LOSE from "../../util/Classes/generateLOSE";
import { HigherlowerModel } from "../../util/Models/higherlowerModel";

import { getHigherLower } from "../../util/Functions/jsonImport";

const button: Button = {
  name: "lower",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const gameId = interaction.customId.split("_")[1];
    const game = await HigherlowerModel.findOne({ id: gameId });

    if (!game) {
      await interaction.reply(
        v2(notice("This game is no longer available.", "warning"), true),
      );
      return;
    }

    if (game.creator !== interaction.user.id) {
      const owner = await client.users
        .fetch(game.creator)
        .catch(() => null);
      await interaction.reply(
        v2(
          notice(
            client.translation.get(
              guildDb?.language != null ? guildDb.language : "en_EN",
              "HigherLower.error.user",
              { user: owner?.username ?? `<@${game.creator}>` },
            ),
            "danger",
          ),
          true,
        ),
      );
      return;
    }

    await interaction.deferUpdate();

    if (
      game &&
      game.items.current.value <=
        game.items.history[game.items.history.length - 1].value
    ) {
      game.score += 1;
      game.items.history.push(game.items.current);

      const gameData = await getHigherLower();

      if (game.items.history.length === gameData.length) {
        interaction.followUp(
          v2(notice("There is no more data available", "warning"), true),
        );
        return;
      }

      let comperator = Math.floor(Math.random() * gameData.length);
      const regenerateComperator = () => {
        comperator = Math.floor(Math.random() * gameData.length);
        if (
          game.items.current.id === gameData[comperator].id ||
          game.items.history.find((i) => i.id === gameData[comperator].id)
        )
          regenerateComperator();
      };
      if (
        game.items.current.id === gameData[comperator].id ||
        game.items.history.find((i) => i.id === gameData[comperator].id)
      )
        regenerateComperator();

      game.items.current = gameData[comperator];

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
    } else {
      const mainRow = new ActionRowBuilder<MessageActionRowComponentBuilder>();

      const randomValue = Math.round(Math.random() * 15);

      const premium = await client.premium.check(interaction?.guildId);

      if (!premium.result && randomValue < 3) {
        mainRow.addComponents([
          new ButtonBuilder()
            .setLabel("Invite")
            .setStyle(ButtonStyle.Link)
            .setEmoji("1009964111045607525")
            .setURL(
              "https://discord.com/oauth2/authorize?client_id=981649513427111957&permissions=275415247936&scope=bot%20applications.commands",
            ),
        ]);
      } else if (!premium.result && randomValue >= 3 && randomValue < 5) {
        mainRow.addComponents([
          new ButtonBuilder()
            .setLabel("Premium")
            .setStyle(ButtonStyle.Link)
            .setEmoji("1256988872160710808")
            .setURL("https://wouldyoubot.gg/premium"),
        ]);
      }
      mainRow.addComponents([
        new ButtonBuilder()
          .setLabel("Try Again")
          .setStyle(ButtonStyle.Primary)
          .setEmoji("1073954835533156402")
          .setCustomId("higherlower")
          .setDisabled(guildDb?.replay != null ? !guildDb.replay : false),
      ]);

      const gameImage = new LOSE();
      gameImage.setGame(game);
      const image = await gameImage.build(game?.score || 0, client);

      await interaction.editReply({
        ...v2(higherLowerLoseCard(client, guildDb, interaction, game, [mainRow])),
        files: [
          new AttachmentBuilder(image)
            .setFile(image)
            .setName("game.png")
            .setSpoiler(false),
        ],
      });
    }
  },
};

export default button;
