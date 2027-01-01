import type { Button } from "../../../interfaces";
import { notice, v2 } from "../../../util/Components";
import { welcomeEmbed } from "../../../util/Models/zod/welcomeEmbed";
import { Modal, type ModalData } from "../../../util/modalHandler";
import {
  syncWelcomeEmbedPreview,
  welcomeEmbedPayload,
} from "../welcomeEmbedEdit";

const button: Button = {
  name: "welcomeEmbedDescription",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const { data } = await new Modal({
      title: "Set Description",
      customId: `WelcomeEmbedEdit-${Math.floor(Math.random() * 1000000) + 1}`,
      fields: [
        {
          customId: "input",
          style: "paragraph",
          label: "What should the embed description be?",
          required: true,
          placeholder: "Welcome to the server!",
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;

    const value = data.fieldValues[0].value;

    const schema = welcomeEmbed({ guildDb, description: value });
    if (
      guildDb.welcomeEmbed &&
      schema.error &&
      schema.error.issues.length > 0
    ) {
      const errors = schema.error.issues
        .map((err) => `${err.path}: ${err.message}`)
        .join("\n");
      await (data?.modal as any).reply(v2(notice(errors, "danger"), true));
      return;
    }

    const overrides = { welcomeEmbedDescription: value };
    await (data.modal as any).deferUpdate();
    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      ...overrides,
    });

    await (data.modal as any).editReply(
      welcomeEmbedPayload(client, guildDb, overrides),
    );
    await syncWelcomeEmbedPreview(client, data.modal, guildDb, overrides);
  },
};

export default button;
