import {
  ActionRowBuilder,
  type MessageActionRowComponentBuilder,
  StringSelectMenuBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { promptCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "welcomeType",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const row =
      new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("selectMenuWelcomeType")
          .setPlaceholder("Select a type")
          .addOptions([
            {
              label: "Regular",
              value: "regular",
              description: "This changes it to use only default messages.",
            },
            {
              label: "Mixed",
              value: "mixed",
              description:
                "This changes it to use both custom & default messages.",
            },
            {
              label: "Custom",
              value: "custom",
              description: "This changes it to use only custom messages.",
            },
          ]),
      );

    await interaction.update(
      v2(
        promptCard(
          client.translation.get(guildDb?.language, "Settings.welcomeType"),
          [row],
        ),
      ),
    );
  },
};

export default button;
