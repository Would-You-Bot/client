import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { welcomeSettingsCard } from "../../util/Defaults/Components/SettingsCards";
import { Modal, type ModalData } from "../../util/modalHandler";

const button: Button = {
  name: "welcomeMessage",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const { data } = await new Modal({
      title: "Edit Welcome Message",
      customId: "welcomeMessage",
      fields: [
        {
          customId: "input",
          style: "paragraph",
          label: "What should the welcome message be?",
          required: true,
          placeholder: "Welcome to the server!",
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;

    const value = data.fieldValues[0].value;

    if (!value || value.length > 300) {
      data?.modal.reply(
        v2(
          notice(
            "The welcome message must be less than 300 characters.",
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      welcomeMessage: value,
    });

    await (data?.modal as any).update(
      v2(welcomeSettingsCard(client, guildDb, { welcomeMessage: value })),
    );
  },
};

export default button;
