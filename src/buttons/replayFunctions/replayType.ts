import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { replaySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "replayType",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const newType = guildDb.replayType === "Channels" ? "Guild" : "Channels";

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      replayType: newType,
    });

    await interaction.update(
      v2(replaySettingsCard(client, guildDb, { replayType: newType })),
    );
  },
};

export default button;
