import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "selectMenuDays",
  cooldown: false,
  execute: async (interaction: any, client, guildDb) => {
    const excludedDays = interaction.values.map((value: string) =>
      Number(value),
    );

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      excludedDays,
    });

    await interaction.update(
      v2(dailySettingsCard(client, guildDb, { excludedDays })),
    );
  },
};

export default button;
