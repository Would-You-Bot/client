import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { welcomeSettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "selectMenuWelcomeType",
  cooldown: false,
  execute: async (interaction: any, client, guildDb) => {
    const welcomeType = interaction.values[0];

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      welcomeType,
    });

    await interaction.update(
      v2(welcomeSettingsCard(client, guildDb, { welcomeType })),
    );
  },
};

export default button;
