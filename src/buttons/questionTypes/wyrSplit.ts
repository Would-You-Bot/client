import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { questionSettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "wyrSplit",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const wyrSplit = !guildDb.wyrSplit;

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      wyrSplit,
    });

    await interaction.update(
      v2(questionSettingsCard(client, guildDb, { wyrSplit })),
    );
  },
};

export default button;
