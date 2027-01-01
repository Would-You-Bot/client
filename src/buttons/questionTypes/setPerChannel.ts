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
  name: "setPerChannel",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const row =
      new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId("selectMenuPerChannel")
          .setPlaceholder(
            client.translation.get(guildDb?.language, "Settings.button.setChannel"),
          )
          .addChannelTypes(ChannelType.GuildText),
      );

    await interaction.update(
      v2(
        promptCard(
          client.translation.get(
            guildDb?.language,
            "Settings.button.setChannel",
          ),
          [row],
        ),
      ),
    );
  },
};

export default button;
