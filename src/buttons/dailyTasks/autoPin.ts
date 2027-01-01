import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { dailySettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "autoPin",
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

    const next = !guildDb.autoPin;

    await client.database.updateGuild(interaction.guild?.id || "", {
      ...guildDb,
      autoPin: next,
    });

    await interaction.update(
      v2(dailySettingsCard(client, guildDb, { autoPin: next })),
    );
  },
};

export default button;
