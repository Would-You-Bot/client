import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { questionSettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "selectMenuCustomTypes",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const customTypes = (interaction as any).values[0];

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      customTypes,
    });

    await interaction.update(
      v2(questionSettingsCard(client, guildDb, { customTypes })),
    );
  },
};

export default button;
