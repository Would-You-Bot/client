import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { replaySettingsCard } from "../../util/Defaults/Components/SettingsCards";
import { Modal, type ModalData } from "../../util/modalHandler";

function isNumericRegex(str: string) {
  return /^\d*\.?\d+$/.test(str);
}

const button: Button = {
  name: "selectMenuReplay",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const { data } = await new Modal({
      title: "Replay Cooldown",
      customId: "selectMenuReplay",
      fields: [
        {
          customId: "input",
          style: "line",
          label: "Provide a replay cooldown in seconds",
          required: true,
          placeholder: "20",
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;

    const value = data.fieldValues[0].value as string;

    const reject = (key: string) => {
      data?.modal.reply(
        v2(
          notice(client.translation.get(guildDb?.language, key), "warning"),
          true,
        ),
      );
    };

    if (!isNumericRegex(value)) {
      reject("Settings.cooldownInvalid");
      return;
    }

    if (Number(value) < 2) {
      reject("Settings.replayCooldownMin");
      return;
    }

    if (Number(value) > 21600) {
      reject("Settings.cooldownTooLong");
      return;
    }

    const channelId = (interaction as any).values[0];
    const existing = guildDb.replayChannels.filter(
      (entry) => entry.id !== channelId,
    );
    const channel = client.channels.cache.get(channelId) as any;

    const replayChannels = [
      {
        id: channelId,
        cooldown: String(Number(value) * 1000),
        name: channel?.name?.slice(0, 25) ?? "",
      },
      ...existing,
    ];

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      replayChannels,
    });

    await (data?.modal as any).update(
      v2(replaySettingsCard(client, guildDb, { replayChannels })),
    );
  },
};

export default button;
