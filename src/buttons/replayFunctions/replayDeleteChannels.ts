import {
  ActionRowBuilder,
  type MessageActionRowComponentBuilder,
  StringSelectMenuBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { promptCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "replayDeleteChannels",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    if (guildDb.replayChannels.length <= 0) {
      await interaction.reply(
        v2(
          notice(
            client.translation.get(
              guildDb?.language,
              "Settings.replayChannelNone",
            ),
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    const row =
      new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("replayDelete")
          .setPlaceholder("Select a channel to remove cooldown from")
          .addOptions(
            guildDb.replayChannels.map((channel) => ({
              label: channel.name,
              value: channel.id,
            })),
          ),
      );

    await interaction.update(
      v2(
        promptCard(
          client.translation.get(guildDb?.language, "Settings.replayChannel"),
          [row],
        ),
      ),
    );
  },
};

export default button;
