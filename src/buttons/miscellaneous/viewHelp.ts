import type { Button } from "../../interfaces";
import { v2 } from "../../util/Components";
import { helpCard } from "../../util/Defaults/Components/UtilityCards";

const button: Button = {
  name: "viewHelp",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const card = await helpCard(client, guildDb);

    await interaction.update(v2(card));
  },
};

export default button;
