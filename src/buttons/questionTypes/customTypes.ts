import {
  ActionRowBuilder,
  type MessageActionRowComponentBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { promptCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "customTypes",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const row =
      new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("selectMenuCustomTypes")
          .setPlaceholder(
            client.translation.get(guildDb?.language, "Settings.button.setGlobal"),
          )
          .setMinValues(1)
          .setMaxValues(1)
          .addOptions(
            new StringSelectMenuOptionBuilder()
              .setLabel("Regular")
              .setValue("regular"),
            new StringSelectMenuOptionBuilder()
              .setLabel("Mixed")
              .setValue("mixed"),
            new StringSelectMenuOptionBuilder()
              .setLabel("Custom")
              .setValue("custom"),
          ),
      );

    await interaction.update(
      v2(
        promptCard(
          client.translation.get(guildDb?.language, "Settings.button.setGlobal"),
          [row],
        ),
      ),
    );
  },
};

export default button;
