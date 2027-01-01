import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "dailyMsg",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const next = !guildDb.dailyMsg;

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      dailyMsg: next,
    });

    await interaction.update(
      v2(dailySettingsCard(client, guildDb, { dailyMsg: next })),
    );
  },
};

export default button;
