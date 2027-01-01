import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { utilitySettingsCard } from "../../util/Defaults/Components/SettingsCards";
import { Modal, type ModalData } from "../../util/modalHandler";

const button: Button = {
  name: "webhookName",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const premium = await client.premium.check(interaction.guildId);

    if (!premium.result) {
      await interaction.reply(
        v2(
          notice(
            client.translation.get(guildDb?.language, "Settings.premium"),
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    const { data } = await new Modal({
      title: "Custom Username",
      customId: "webhookNameModal",
      fields: [
        {
          customId: "input",
          style: "line",
          label: "Provide a username for QOTD webhooks",
          required: true,
          placeholder: "This username will be used for QOTD webhooks",
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;

    const value = data.fieldValues[0].value ?? "";
    const filter = ["Discord", "discord", "Everyone", "everyone", "clyde", "Clyde"];

    if (filter.some((word) => value.includes(word))) {
      data?.modal.reply(
        v2(
          notice(
            client.translation.get(guildDb?.language, "Settings.filter"),
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      webhookName: value,
    });

    await (data?.modal as any).update(
      v2(utilitySettingsCard(client, guildDb, { webhookName: value })),
    );
  },
};

export default button;
