import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";
import { Modal, type ModalData } from "../../util/modalHandler";

function isFormat(str: string) {
  return /^(?:[01]\d|2[0-4]):(?:00|05|10|15|20|25|30|35|40|45|50|55)$/.test(
    str,
  );
}

const button: Button = {
  name: "dailyInterval",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const { data } = await new Modal({
      title: "Daily Post Time",
      customId: "dailyInterval",
      fields: [
        {
          customId: "input",
          style: "line",
          label: "When should the message be posted? (HH:MM)",
          required: true,
          placeholder: guildDb.dailyInterval,
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;

    const value = data.fieldValues[0].value ?? "";

    if (guildDb.dailyInterval === value) {
      data?.modal.reply(
        v2(
          notice(
            client.translation.get(guildDb?.language, "Settings.intervalSame"),
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    if (!isFormat(value)) {
      data?.modal.reply(
        v2(
          notice(
            client.translation.get(
              guildDb?.language,
              "Settings.intervalInvalid",
            ),
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      dailyInterval: value,
    });

    await (data?.modal as any).update(
      v2(dailySettingsCard(client, guildDb, { dailyInterval: value })),
    );
  },
};

export default button;
