import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "dailyThread",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const next = !guildDb.dailyThread;

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      dailyThread: next,
    });

    await interaction.update(
      v2(dailySettingsCard(client, guildDb, { dailyThread: next })),
    );
  },
};

export default button;
