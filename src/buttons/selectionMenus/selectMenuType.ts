import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "selectMenuType",
  cooldown: false,
  execute: async (interaction: any, client, guildDb) => {
    const customTypes = interaction.values[0];

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      customTypes,
    });

    await interaction.update(
      v2(dailySettingsCard(client, guildDb, { customTypes })),
    );
  },
};

export default button;
