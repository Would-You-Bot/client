import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { utilitySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "deleteCustomPerm",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      customPerm: null,
    });

    await interaction.update(
      v2(utilitySettingsCard(client, guildDb, { customPerm: null })),
    );
  },
};

export default button;
