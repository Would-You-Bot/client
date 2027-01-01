import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { commandSettingsCard } from "../../util/Defaults/Components/SettingsCards";
import { Modal, type ModalData } from "../../util/modalHandler";

function isNumericRegex(str: string) {
  return /^\d*\.?\d+$/.test(str);
}

const button: Button = {
  name: "commandCooldown",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const { data } = await new Modal({
      title: "Command Cooldown",
      customId: "commandCooldown",
      fields: [
        {
          customId: "input",
          style: "line",
          label: "Provide a command cooldown in seconds",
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

    if ((guildDb.commandCooldown / 1000).toString() === value) {
      reject("Settings.commandSame");
      return;
    }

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

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      commandCooldown: Number(value) * 1000,
    });

    await (data?.modal as any).update(
      v2(
        commandSettingsCard(client, guildDb, {
          commandCooldown: Number(value) * 1000,
        }),
      ),
    );
  },
};

export default button;
