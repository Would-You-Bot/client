import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import {
  commandSettingsCard,
  dailySettingsCard,
  questionSettingsCard,
  replaySettingsCard,
  utilitySettingsCard,
  welcomeSettingsCard,
} from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "settingsMenu",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const page = interaction.customId.replace("settingsMenu_", "");

    let card;
    switch (page) {
      case "daily":
        card = dailySettingsCard(client, guildDb);
        break;
      case "buttons":
        card = replaySettingsCard(client, guildDb, {
          titleKey: "Settings.embed.cooldownsTitle",
        });
        break;
      case "commands":
        card = commandSettingsCard(
          client,
          guildDb,
          {},
          "Settings.embed.cooldownsTitle",
        );
        break;
      case "questions":
        card = questionSettingsCard(client, guildDb);
        break;
      case "welcome":
        card = welcomeSettingsCard(client, guildDb);
        break;
      case "utility":
        card = utilitySettingsCard(client, guildDb);
        break;
    }

    if (!card) {
      await interaction.deferUpdate();
      return;
    }

    await interaction.update(v2(card));
  },
};

export default button;
