import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { commandSettingsCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "cooldownCommands",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    await interaction.update(
      v2(
        commandSettingsCard(
          client,
          guildDb,
          {},
          "Settings.embed.cooldownsTitle",
        ),
      ),
    );
  },
};

export default button;
