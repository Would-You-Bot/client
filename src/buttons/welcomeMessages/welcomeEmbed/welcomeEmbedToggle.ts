import type { Button } from "../../../interfaces";
import { notice, v2 } from "../../../util/Components";
import { welcomeEmbed } from "../../../util/Models/zod/welcomeEmbed";
import {
  syncWelcomeEmbedPreview,
  welcomeEmbedPayload,
} from "../welcomeEmbedEdit";

const button: Button = {
  name: "welcomeEmbedToggle",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const schema = welcomeEmbed({ guildDb });
    if (schema.error && schema.error.issues.length > 0) {
      const errors = schema.error.issues
        .map((err) => `${err.path}: ${err.message}`)
        .join("\n");
      await interaction.reply(v2(notice(errors, "danger"), true));
      return;
    }

    const overrides = { welcomeEmbed: !guildDb.welcomeEmbed };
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
