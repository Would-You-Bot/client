import {
  ActionRowBuilder,
  type MessageActionRowComponentBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { promptCard } from "../../util/Defaults/Components/SettingsCards";

const days = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

const button: Button = {
  name: "daySelection",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const row =
      new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("selectMenuDays")
          .setPlaceholder("Click on any of the days.")
          .setMinValues(0)
          .setMaxValues(6)
          .addOptions(
            days.map((day, index) =>
              new StringSelectMenuOptionBuilder()
                .setLabel(
                  client.translation.get(
                    guildDb?.language,
                    `Settings.select.${day}`,
                  ),
                )
                .setDefault(guildDb.excludedDays.includes(index))
                .setValue(String(index)),
            ),
          ),
      );

    await interaction.update(
      v2(
        promptCard(
          client.translation.get(guildDb?.language, "Settings.daysSelection"),
          [row],
        ),
      ),
    );
  },
};

export default button;
