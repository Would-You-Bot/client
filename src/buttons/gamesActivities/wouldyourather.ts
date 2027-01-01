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
import { formatRatherQuestion } from "../../util/Functions/ratherFormat";

const button: Button = {
  name: "wouldyourather",
  cooldown: true,
  execute: async (interaction: any, client, guildDb) => {
    await interaction.deferUpdate();
    await interaction.editReply(
      lockedV2(interaction.message.components, 1, "This question is no longer active."),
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

    if (guildDb && !guildDb.replay)
      return interaction.followUp(
        v2(
          notice(
            client.translation.get(
              guildDb?.language,
              "Rather.replays.disabled",
            ),
            "warning",
          ),
          true,
        ),
      );

    const mainRow = new ActionRowBuilder<MessageActionRowComponentBuilder>();

    const randomValue = Math.round(Math.random() * 15);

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
        .setLabel("New Question")
        .setStyle(ButtonStyle.Primary)
        .setEmoji("1073954835533156402")
        .setCustomId("wouldyourather")
        .setDisabled(guildDb?.replay != null ? !guildDb.replay : false),
    ]);

    const time = 60_000;
    const three_minutes = 3 * 60 * 1e3;

    const { row, id } = await client.voting.generateVoting(
      interaction.guildId ? (interaction.guildId as string) : null,
      interaction.channelId,
      time < three_minutes
        ? new Date(0)
        : new Date(~~((Date.now() + time) / 1000)),
      "wouldyourather",
      splitQuestion ?? WYR.question,
    );

    const card = guildDb?.classicMode
      ? gameCard(
          interaction,
          WYR.id,
          WYR.question,
          "wyr",
          [],
          splitQuestion ?? undefined,
        )
      : gameCard(
          interaction,
          WYR.id,
          WYR.question,
          "wyr",
          [row, mainRow],
          splitQuestion ?? undefined,
        );

    const message = await interaction.followUp(v2(card));
    if (guildDb?.classicMode) {
      await message.react("🅰️");
      await message.react("🇧");
    }
    return;
  },
};

export default button;
