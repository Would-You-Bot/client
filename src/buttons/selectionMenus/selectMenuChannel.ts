import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "selectMenuChannel",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const newChannel = (interaction as any).values[0];

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      dailyChannel: newChannel,
    });

    await interaction.update(
      v2(dailySettingsCard(client, guildDb, { dailyChannel: newChannel })),
    );
  },
};

export default button;
