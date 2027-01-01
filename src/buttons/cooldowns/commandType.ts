import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { commandSettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "commandType",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const newType = guildDb.commandType === "Command" ? "User" : "Command";

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      commandType: newType,
    });

    interaction.update(
      v2(commandSettingsCard(client, guildDb, { commandType: newType })),
    );
  },
};

export default button;
