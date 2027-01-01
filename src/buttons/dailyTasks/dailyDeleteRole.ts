import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "deleteDailyRole",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      dailyRole: null,
    });

    await interaction.update(
      v2(dailySettingsCard(client, guildDb, { dailyRole: null })),
    );
  },
};

export default button;
