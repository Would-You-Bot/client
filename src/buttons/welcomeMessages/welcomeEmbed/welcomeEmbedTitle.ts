import type { Button } from "../../../interfaces";
import { notice, v2 } from "../../../util/Components";
import { welcomeEmbed } from "../../../util/Models/zod/welcomeEmbed";
import { Modal, type ModalData } from "../../../util/modalHandler";
import {
  syncWelcomeEmbedPreview,
  welcomeEmbedPayload,
} from "../welcomeEmbedEdit";

const button: Button = {
  name: "welcomeEmbedTitle",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const { data } = await new Modal({
      title: "Set Embed Title",
      customId: `WelcomeEmbedEdit-${Math.floor(Math.random() * 1000000) + 1}`,
      fields: [
        {
          customId: "input",
          style: "line",
          label: "What should the embed title be?",
          placeholder: "Welcome to the server!",
        },
        {
          customId: "footerURL",
          style: "line",
          label: "What should the title URL be? (Optional)",
          required: false,
          placeholder: "https://i.imgur.com/zw4yhxv.jpeg",
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;

    const title = data.fieldValues[0].value
      ? data.fieldValues[0].value
      : guildDb.welcomeEmbedTitle || undefined;
    const titleURL = data?.fieldValues[1]?.value
      ? data.fieldValues[1].value
      : guildDb.welcomeEmbedTitleURL || undefined;

    const schema = welcomeEmbed({
      guildDb,
      title,
      titleURL: titleURL || undefined,
    });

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

    const overrides = {
      welcomeEmbedTitle: title || null,
      welcomeEmbedTitleURL: titleURL || null,
    };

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
