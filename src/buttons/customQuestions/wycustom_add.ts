import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageActionRowComponentBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { Colors, panel, v2 } from "../../util/Components";
import { reportError } from "../../util/errorHandler";

const button: Button = {
  name: "wycustom_add",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    try {
      const id = interaction.customId.replace("-", ":").split(":")[1];
      const data = client.customAdd.get(id);
      if (!data) {
        interaction.deferUpdate();
        return;
      }

      const typeLabel =
        data?.type === "wouldyourather"
          ? client.translation.get(
              guildDb?.language,
              "wyCustom.success.embedAdd.descWYR",
            )
          : data?.type === "wwyd"
            ? client.translation.get(
                guildDb?.language,
                "wyCustom.success.embedAdd.descWWYD",
              )
            : client.translation.get(
                guildDb?.language,
                "wyCustom.success.embedAdd.descNHIE",
              );

      const description = `${client.translation.get(
        guildDb?.language,
        "wyCustom.success.embedAdd.success",
        { type: typeLabel },
      )}\n\n**${client.translation.get(
        guildDb?.language,
        "wyCustom.success.embedAdd.descID",
      )}**: ${id}\n**${client.translation.get(
        guildDb?.language,
        "wyCustom.success.embedAdd.descCat",
      )}**: ${data.type}\n\n**${client.translation.get(
        guildDb?.language,
        "wyCustom.success.embedAdd.descCont",
      )}**: \`${data.text}\``;

      const row = new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel("Add")
          .setStyle(ButtonStyle.Primary)
          .setDisabled(true)
          .setCustomId("add"),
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

      const filtered = guildDb.customMessages.filter(
        (c) => c.id.toString() !== id,
      );
      filtered.push({
        id,
        question: data.text,
        type: data.type,
      });

      await client.database.updateGuild(
        interaction.guildId || "",
        {
          ...guildDb,
          customMessages: filtered,
        },
        true,
      );

      client.customAdd.delete(id);
      await interaction.update(v2(card));
    } catch (e) {
      await reportError(client, interaction, e, {
        language: guildDb?.language,
        context: "button wycustom_add",
      });
    }
  },
};

export default button;
