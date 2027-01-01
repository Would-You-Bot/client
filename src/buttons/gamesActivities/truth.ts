import {
  ActionRowBuilder,
  ButtonBuilder,
  type MessageActionRowComponentBuilder,
  PermissionFlagsBits,
  ButtonStyle,
} from "discord.js";

import type { Button } from "../../interfaces";
import { lockedV2, notice, v2 } from "../../util/Components";
import { gameCard } from "../../util/Defaults/Components/GameCards";
import { getQuestionsByType } from "../../util/Functions/jsonImport";

const button: Button = {
  name: "truth",
  cooldown: true,
  execute: async (interaction: any, client, guildDb) => {
    await interaction.deferUpdate();
    await interaction.editReply(
      lockedV2(interaction.message.components, 0, "This question is no longer active."),
    );
    if (interaction.guild) {
      if (interaction.channel.isThread()) {
        if (
          !interaction.channel
            ?.permissionsFor(interaction.user.id)
            .has(PermissionFlagsBits.SendMessagesInThreads)
        ) {
          return interaction.followUp(
            v2(
              notice(
                "You don't have permission to use this button in this channel!",
                "danger",
              ),
              true,
            ),
          );
        }
      } else if (
        !interaction.channel
          ?.permissionsFor(interaction.user.id)
          .has(PermissionFlagsBits.SendMessages)
      ) {
        return interaction.followUp(
          v2(
            notice(
              "You don't have permission to use this button in this channel!",
              "danger",
            ),
            true,
          ),
        );
      }
    }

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
    const row2 = new ActionRowBuilder<MessageActionRowComponentBuilder>();
    let components: ActionRowBuilder<MessageActionRowComponentBuilder>[];

    const randomValue = Math.round(Math.random() * 15);

    if (!premium.result && randomValue < 3) {
      row2.addComponents([
        new ButtonBuilder()
          .setLabel("Invite")
          .setStyle(ButtonStyle.Link)
          .setEmoji("1009964111045607525")
          .setURL(
            "https://discord.com/oauth2/authorize?client_id=981649513427111957&permissions=275415247936&scope=bot%20applications.commands",
          ),
      ]);
      components = [row, row2];
    } else if (!premium.result && randomValue >= 3 && randomValue < 5) {
      row2.addComponents([
        new ButtonBuilder()
          .setLabel("Premium")
          .setStyle(ButtonStyle.Link)
          .setEmoji("1256988872160710808")
          .setURL("https://wouldyoubot.gg/premium"),
      ]);
      components = [row, row2];
    } else {
      components = [row];
    }
    row.addComponents([
      new ButtonBuilder().setLabel("Truth").setStyle(ButtonStyle.Success).setCustomId("truth"),
      new ButtonBuilder().setLabel("Dare").setStyle(ButtonStyle.Danger).setCustomId("dare"),
      new ButtonBuilder().setLabel("Random").setStyle(ButtonStyle.Primary).setCustomId("random"),
    ]);

    const card = guildDb?.classicMode
      ? gameCard(interaction, TRUTH.id, TRUTH.question, "truth")
      : gameCard(interaction, TRUTH.id, TRUTH.question, "truth", components);

    await interaction.followUp(v2(card));
  },
};

export default button;
