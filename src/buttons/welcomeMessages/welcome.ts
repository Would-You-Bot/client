import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { welcomeSettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "welcome",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const welcome = !guildDb.welcome;

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      welcome,
    });

    await interaction.update(
      v2(welcomeSettingsCard(client, guildDb, { welcome })),
    );
  },
};

export default button;
