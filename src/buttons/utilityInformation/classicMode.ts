import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { utilitySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "classicMode",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const classicMode = !guildDb.classicMode;

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      classicMode,
    });

    await interaction.update(
      v2(utilitySettingsCard(client, guildDb, { classicMode })),
    );
  },
};

export default button;
