import type { Button } from "../../../interfaces";
import {
  syncWelcomeEmbedPreview,
  welcomeEmbedFields,
  welcomeEmbedPayload,
} from "../welcomeEmbedEdit";

const button: Button = {
  name: "welcomeEmbedDelete",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const key = interaction.customId.replace("welcomeEmbedDelete_", "");
    const property = welcomeEmbedFields[key];

    if (!property) {
      await interaction.deferUpdate();
      return;
    }

    const overrides = { [property]: null };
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
