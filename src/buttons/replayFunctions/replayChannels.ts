import {
  ActionRowBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
  type MessageActionRowComponentBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { promptCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "replayChannels",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    if (guildDb.replayChannels.length >= 15) {
      await interaction.reply(
        v2(
          notice(
            client.translation.get(
              guildDb?.language,
              "Settings.replayChannelLimit",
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
        new ChannelSelectMenuBuilder()
          .setCustomId("selectMenuReplay")
          .setPlaceholder("Select a channel")
          .addChannelTypes(ChannelType.GuildText),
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
