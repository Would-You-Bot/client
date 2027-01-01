import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { replaySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "replayBy",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const newType = guildDb.replayBy === "Guild" ? "User" : "Guild";

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      replayBy: newType,
    });

    await interaction.update(
      v2(replaySettingsCard(client, guildDb, { replayBy: newType })),
    );
  },
};

export default button;
