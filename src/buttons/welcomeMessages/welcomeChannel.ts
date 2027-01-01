import {
  ActionRowBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
  type MessageActionRowComponentBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { promptCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "welcomeChannel",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const row =
      new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId("selectMenuWelcome")
          .setPlaceholder("Select a channel")
          .addChannelTypes(ChannelType.GuildText),
      );

    await interaction.update(
      v2(
        promptCard(
          client.translation.get(guildDb?.language, "Settings.dailyChannel"),
          [row],
        ),
      ),
    );
  },
};

export default button;
