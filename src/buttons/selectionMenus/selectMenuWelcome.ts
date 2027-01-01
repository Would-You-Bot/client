import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { welcomeSettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "selectMenuWelcome",
  cooldown: false,
  execute: async (interaction: any, client, guildDb) => {
    const welcomeChannel = interaction.values[0];

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      welcomeChannel,
    });

    await interaction.update(
      v2(welcomeSettingsCard(client, guildDb, { welcomeChannel })),
    );
  },
};

export default button;
