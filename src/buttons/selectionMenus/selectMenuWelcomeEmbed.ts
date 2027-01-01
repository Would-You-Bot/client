import type { Button } from "../../interfaces";
import { reportError } from "../../util/errorHandler";
import {
  syncWelcomeEmbedPreview,
  welcomeEmbedFields,
  welcomeEmbedPayload,
} from "../welcomeMessages/welcomeEmbedEdit";

const button: Button = {
  name: "selectMenuWelcomeEmbed",
  cooldown: false,
  execute: async (interaction: any, client, guildDb) => {
    try {
      const selected = interaction.values[0];
      const property = welcomeEmbedFields[selected];
      if (!property) return;

      const overrides = { [property]: null };

      await interaction.deferUpdate();
      await client.database.updateGuild(interaction.guild?.id || "", {
        ...guildDb,
        ...overrides,
      });

      await interaction.editReply(
        welcomeEmbedPayload(client, guildDb, overrides),
      );
      await syncWelcomeEmbedPreview(client, interaction, guildDb, overrides);
    } catch (error) {
      await reportError(client, interaction, error, {
        language: guildDb?.language,
        context: "select menu welcome embed",
      });
    }
  },
};

export default button;
