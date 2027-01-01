import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { questionSettingsCard } from "../../util/Defaults/Components/SettingsCards";
import { Modal, type ModalData } from "../../util/modalHandler";

const typeRegex = /^(regular|custom|mixed)$/;

const button: Button = {
  name: "selectMenuPerChannel",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const newChannel = (interaction as any).values[0];
    const chan = interaction.guild?.channels.cache.get(newChannel);
    const { data } = await new Modal({
      title: `${chan?.name}'s Question Type`,
      customId: "questionTypePerChannel",
      fields: [
        {
          customId: "input",
          style: "line",
          label: "Choose: Regular, Custom, or Mixed",
          required: true,
          placeholder: guildDb.customTypes,
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;

    const value = data.fieldValues[0].value ?? "";
    if (!typeRegex.test(value)) {
      data?.modal.reply(
        v2(
          notice(
            client.translation.get(
              guildDb?.language,
              "Settings.button.typeRegex",
            ),
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    const channelTypes = guildDb.channelTypes.filter(
      (entry) => entry.channelId !== newChannel,
    );
    channelTypes.push({
      channelId: newChannel,
      questionType: value as "regular" | "custom" | "mixed",
    });

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      channelTypes,
    });

    await (data?.modal as any).update(
      v2(questionSettingsCard(client, guildDb, { channelTypes })),
    );
  },
};

export default button;
