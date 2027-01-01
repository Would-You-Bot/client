import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageActionRowComponentBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { Colors, panel, v2 } from "../../util/Components";

const button: Button = {
  name: "wycustom_accept",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      customMessages: [],
    });

    const row = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel("Accept")
        .setStyle(ButtonStyle.Danger)
        .setDisabled(true)
        .setCustomId("accept"),
      new ButtonBuilder()
        .setLabel("Decline")
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true)
        .setCustomId("decline"),
    );

    const card = panel({
      title: client.translation.get(
        guildDb?.language,
        "wyCustom.success.embedRemoveAll.accept",
      ),
      color: Colors.brand,
      footer: "Would You",
      rows: [row],
    });

    await interaction.update(v2(card));
  },
};

export default button;
