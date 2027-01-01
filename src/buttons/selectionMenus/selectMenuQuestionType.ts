import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "selectMenuQuestionType",
  cooldown: false,
  execute: async (interaction: any, client, guildDb) => {
    const dailyQuestionType = interaction.values as string[];

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      dailyQuestionType,
    });

    await interaction.update(
      v2(dailySettingsCard(client, guildDb, { dailyQuestionType })),
    );
  },
};

export default button;
