import type { Button } from "../../../interfaces";
import { v2 } from "../../../util/Components";
import { welcomeSettingsCard } from "../../../util/Defaults/Components/SettingsCards";
import { closeWelcomeEmbedPreview } from "../welcomeEmbedEdit";

const button: Button = {
  name: "welcomeEmbed",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    await interaction.update(v2(welcomeSettingsCard(client, guildDb)));
    await closeWelcomeEmbedPreview(client, interaction);
  },
};

export default button;
