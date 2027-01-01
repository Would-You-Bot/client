import { RoleSelectMenuBuilder } from "discord.js";
import type { Button } from "../../interfaces";
import { actionRow, overflowMenu, v2, type Row } from "../../util/Components";
import { promptCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "customPerm",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const rows: Row[] = [
      actionRow(
        new RoleSelectMenuBuilder()
          .setCustomId("selectMenuCustomRole")
          .setPlaceholder("Select a role that can add custom messages."),
      ),
    ];

    if (guildDb?.customPerm) {
      rows.push(
        actionRow(
          overflowMenu([
            {
              label: client.translation.get(
                guildDb?.language,
                "Settings.components.common.actions",
              ),
              items: [
                {
                  label: client.translation.get(
                    guildDb?.language,
                    "Settings.components.roleActions.removeCustomPerm",
                  ),
                  customId: "deleteCustomPerm",
                  danger: true,
                  emoji: "🗑️",
                },
              ],
            },
          ]),
        ),
      );
    }

    await interaction.update(
      v2(
        promptCard(
          client.translation.get(guildDb?.language, "Settings.customPerm"),
          rows,
        ),
      ),
    );
  },
};

export default button;
