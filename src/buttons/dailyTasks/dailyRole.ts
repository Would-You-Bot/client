import {
  ButtonStyle,
  RoleSelectMenuBuilder,
} from "discord.js";
import type { Button } from "../../interfaces";
import { actionRow, overflowMenu, v2, type Row } from "../../util/Components";
import { promptCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "dailyRole",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const rows: Row[] = [
      actionRow(
        new RoleSelectMenuBuilder()
          .setCustomId("selectMenuRole")
          .setPlaceholder("Select a role"),
      ),
    ];

    if (guildDb?.dailyRole) {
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
                    "Settings.components.roleActions.removeDailyRole",
                  ),
                  customId: "deleteDailyRole",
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
          client.translation.get(guildDb?.language, "Settings.dailyRole"),
          rows,
        ),
      ),
    );
  },
};

export default button;
