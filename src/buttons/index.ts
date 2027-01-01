import { captureException } from "@sentry/node";
import type { ButtonInteraction } from "discord.js";
import type { Event } from "../interfaces";
import { notice, v2 } from "../util/Components";
import { reportError } from "../util/errorHandler";
import type { IGuildModel } from "../util/Models/guildModel";
import { UserModel } from "../util/Models/userModel";
import type WouldYou from "../util/wouldYou";

const dynamicButtons: [string, string][] = [
  ["wycustom_add", "wycustom_add"],
  ["wycustom_remove", "wycustom_remove"],
  ["wycustom_view_", "wycustom_view"],
  ["voting_", "voting"],
  ["result_", "result"],
  ["higher_", "higher"],
  ["lower_", "lower"],
  ["settingsMenu_", "settingsMenu"],
  ["welcomeEmbedDelete_", "welcomeEmbedDelete"],
];

const replyStats: Record<string, string> = {
  wouldyourather: "wouldyourather.used.replay",
  neverhaveiever: "neverhaveiever.used.replay",
  higherlower: "higherlower.used.replay",
  wwyd: "whatwouldyoudo.used.replay",
  truth: "truth.used.replay",
  dare: "dare.used.replay",
  random: "random.used.replay",
};

const buttonInteractionEvent: Event = {
  event: "interactionCreate",
  execute: async (client: WouldYou, interaction: ButtonInteraction) => {
    let guildDb: IGuildModel | any;

    try {
      console.log(
        `[INFO] INTERACTION ${interaction.id} RUN BY (${interaction.user.id}, ${interaction.user.username}) CLICKED ${interaction.customId}`,
      );

      let button = client.buttons.get(interaction.customId);
      let bypass = false;

      if (!button) {
        const mapped = dynamicButtons.find(([prefix]) =>
          interaction.customId.startsWith(prefix),
        );
        if (mapped) {
          button = client.buttons.get(mapped[1]);
          bypass = Boolean(button);
        }
      }

      if (!button) {
        await interaction.reply(
          v2(notice("Please use the command again.", "warning"), true),
        );
        return;
      }

      const customId = interaction.customId.split("_");
      const increments: Record<string, number> = {};

      if (customId[3]) {
        if (
          customId[2] === "neverhaveiever" ||
          customId[2] === "wouldyourather"
        ) {
          const action = Number(customId[3]) === 0 ? "yes" : "no";
          increments[`${customId[2]}.${action}`] = 1;
        }
      }

      const fieldPath = replyStats[interaction.customId];
      if (fieldPath) increments[fieldPath] = (increments[fieldPath] ?? 0) + 1;

      if (Object.keys(increments).length > 0) {
        UserModel.updateOne(
          { userID: interaction.user.id },
          {
            $inc: increments,
            $setOnInsert: { userID: interaction.user.id },
          },
          { upsert: true, setDefaultsOnInsert: true },
        ).catch((err) => captureException(err));
      }

      if (interaction.guildId !== null) {
        guildDb = await client.database.getGuild(interaction.guildId, true);
      }

      let cooldownKey: string | undefined;
      let cooldown = 0;

      if (
        guildDb != null &&
        !bypass &&
        button.cooldown !== false &&
        guildDb.replayBy === "User"
      ) {
        const channelSettings =
          guildDb.replayType === "Channels"
            ? guildDb.replayChannels.find(
                (x: any) => x.id === interaction.channelId,
              )
            : null;

        if (channelSettings) {
          cooldownKey = `${interaction.user?.id}-${interaction.channelId}`;
          cooldown = Number(channelSettings.cooldown);
        } else if (guildDb.replayType === "Guild") {
          cooldownKey = interaction.user?.id;
          cooldown = Number(
            guildDb?.replayCooldown != null ? guildDb.replayCooldown : 0,
          );
        }
      } else if (
        guildDb != null &&
        !bypass &&
        button.cooldown !== false &&
        guildDb.replayBy === "Guild"
      ) {
        cooldownKey = interaction.guild?.id;
        cooldown = Number(
          guildDb?.replayCooldown != null ? guildDb.replayCooldown : 0,
        );
      }

      if (cooldownKey && cooldown) {
        if (
          client.used.has(cooldownKey) &&
          client.used.get(cooldownKey)! > Date.now()
        ) {
          await interaction.reply(
            v2(
              notice(
                `You can use this button again <t:${Math.floor(client.used.get(cooldownKey) / 1000)}:R>!`,
                "warning",
              ),
              true,
            ),
          );
          return;
        }
        client.used.set(cooldownKey, Date.now() + cooldown);
        setTimeout(() => client.used.delete(cooldownKey!), cooldown);
      }

      await button.execute(
        interaction,
        client,
        guildDb satisfies IGuildModel,
      );
    } catch (err) {
      await reportError(client, interaction, err, {
        language: guildDb?.language,
        context: `button ${interaction.customId}`,
      });
    }
  },
};

export default buttonInteractionEvent;
