import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { commandSettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "commandBy",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const newType = guildDb.commandBy === "Guild" ? "User" : "Guild";

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      commandBy: newType,
    });

    await interaction.update(
      v2(commandSettingsCard(client, guildDb, { commandBy: newType })),
    );
  },
};

export default button;
