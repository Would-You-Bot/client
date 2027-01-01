import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";
import { Modal, type ModalData } from "../../util/modalHandler";

function isValid(tz: string) {
  if (!Intl || !Intl.DateTimeFormat().resolvedOptions().timeZone) {
    return false;
  }

  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch (err) {
    return false;
  }
}

function dateType(tz: string) {
  if (!tz.includes("/")) return false;
  return tz.split("/").length === 2;
}

const button: Button = {
  name: "dailyTimezone",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const { data } = await new Modal({
      title: "Daily Message Timezone",
      customId: "dailyTimezone",
      fields: [
        {
          customId: "input",
          style: "line",
          label: "Provide a timezone",
          required: true,
          placeholder: guildDb.dailyTimezone,
        },
      ],
    } as ModalData).getData(interaction);

    if (!data) return;

    const value = data.fieldValues[0].value ?? "";

    const reject = (key: string) => {
      data?.modal.reply(
        v2(
          notice(client.translation.get(guildDb?.language, key), "warning"),
          true,
        ),
      );
    };

    if (guildDb.dailyTimezone.toLowerCase() === value.toLowerCase()) {
      reject("Settings.errorSame");
      return;
    }

    if (!isValid(value)) {
      reject("Settings.errorInvalid");
      return;
    }

    if (!dateType(value)) {
      reject("Settings.errorInvalid");
      return;
    }

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      dailyTimezone: value,
    });

    await (data?.modal as any).update(
      v2(dailySettingsCard(client, guildDb, { dailyTimezone: value })),
    );
  },
};

export default button;
