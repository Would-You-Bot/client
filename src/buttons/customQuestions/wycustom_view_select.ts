import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { customViewCard } from "../../util/Functions/customView";

const button: Button = {
  name: "wycustom_view_select",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const value = (interaction as any).values?.[0];
    const card = customViewCard(client, guildDb, value, 0);
    if (!card) {
      await interaction.update(
        v2(
          notice(
            client.translation.get(guildDb?.language, "wyCustom.error.empty"),
            "info",
          ),
        ),
      );
      return;
    }

    await interaction.update(v2(card));
  },
};

export default button;
