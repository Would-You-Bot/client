import {
  ButtonBuilder,
  ButtonStyle,
  type GuildMember,
} from "discord.js";
import type { Button } from "../../interfaces";
import { actionRow, v2 } from "../../util/Components";
import { placeholdersCard } from "../../util/Defaults/Components/UtilityCards";

const button: Button = {
  name: "welcomePlaceholders",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const member = interaction.member as GuildMember;
    const row = actionRow(
      new ButtonBuilder()
        .setCustomId("welcomeEmbed")
        .setEmoji("1308672399188820023")
        .setLabel(
          client.translation.get(
            guildDb?.language,
            "Settings.button.welcomeEmbed",
          ),
        )
        .setStyle(ButtonStyle.Primary),
    );

    await interaction.update(
      v2(placeholdersCard(client, guildDb, member, [row])),
    );
  },
};

export default button;
