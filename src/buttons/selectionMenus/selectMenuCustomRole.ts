import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { utilitySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "selectMenuCustomRole",
  cooldown: false,
  execute: async (interaction: any, client, guildDb) => {
    const customPerm = interaction.values[0];

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      customPerm,
    });

    await interaction.update(
      v2(utilitySettingsCard(client, guildDb, { customPerm })),
    );
  },
};

export default button;
