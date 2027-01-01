import type { Button } from "../../../interfaces";
import {
  syncWelcomeEmbedPreview,
  welcomeEmbedPayload,
} from "../welcomeEmbedEdit";

const button: Button = {
  name: "welcomeEmbedTimestamp",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const overrides = { welcomeEmbedTimestamp: !guildDb.welcomeEmbedTimestamp };

    await interaction.deferUpdate();
    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      ...overrides,
    });

    await interaction.editReply(welcomeEmbedPayload(client, guildDb, overrides));
    await syncWelcomeEmbedPreview(client, interaction, guildDb, overrides);
  },
};

export default button;
