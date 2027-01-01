import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { privacyCard } from "../../util/Defaults/Components/SettingsCards";

const button: Button = {
  name: "privacy",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const db = await client.database.getUser(interaction.user.id);
    const next = !db?.votePrivacy;

    await client.database.updateUser(interaction.user.id, {
      votePrivacy: next,
    });

    await interaction.update(v2(privacyCard(client, guildDb, next)));
  },
};

export default button;
