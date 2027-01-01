import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageActionRowComponentBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { Colors, panel, v2 } from "../../util/Components";

const button: Button = {
  name: "wycustom_remove",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const id = interaction.customId.replace("-", ":").split(":")[1];
    const data = client.customAdd.get(id);
    if (!data) {
      interaction.deferUpdate();
      return;
    }

    const description = `**${client.translation.get(
      guildDb?.language,
      "wyCustom.success.embedAdd.descID",
    )}**: ${id}\n**${client.translation.get(
      guildDb?.language,
      "wyCustom.success.embedAdd.descCat",
    )}**: ${data.type}\n\n**${client.translation.get(
      guildDb?.language,
      "wyCustom.success.embedAdd.descCont",
    )}**: \`${data.original}\``;

    const row = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel("Add")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(true)
        .setCustomId("add"),
      new ButtonBuilder()
        .setLabel("Don't Add")
        .setDisabled(true)
        .setStyle(ButtonStyle.Secondary)
        .setCustomId("remove"),
    );

    const card = panel({
      title: client.translation.get(
        guildDb?.language,
        "wyCustom.success.embedAdd.title",
      ),
      description,
      color: Colors.brand,
      footer: "Would You",
      rows: [row],
    });

    client.customAdd.delete(id);
    await interaction.update(v2(card));
  },
};

export default button;
