import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { welcomeSettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "welcomePing",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const welcomePing = !guildDb.welcomePing;

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      welcomePing,
    });

    await interaction.update(
      v2(welcomeSettingsCard(client, guildDb, { welcomePing })),
    );
  },
};

export default button;
