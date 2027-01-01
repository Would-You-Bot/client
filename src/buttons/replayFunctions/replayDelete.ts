import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { replaySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "replayDelete",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const channelId = (interaction as any).values[0];
    const replayChannels = guildDb.replayChannels.filter(
      (c) => c.id !== channelId,
    );

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      replayChannels,
    });

    await interaction.update(
      v2(replaySettingsCard(client, guildDb, { replayChannels })),
    );
  },
};

export default button;
