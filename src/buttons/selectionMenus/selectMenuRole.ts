import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "selectMenuRole",
  cooldown: false,
  execute: async (interaction: any, client, guildDb) => {
    const dailyRole = interaction.values[0];

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      dailyRole,
    });

    await interaction.update(
      v2(dailySettingsCard(client, guildDb, { dailyRole })),
    );
  },
};

export default button;
