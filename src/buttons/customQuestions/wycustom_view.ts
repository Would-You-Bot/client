import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import { customViewCard } from "../../util/Functions/customView";

const ACTIONS = ["first", "previous", "next", "last"] as const;

const button: Button = {
  name: "wycustom_view",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const [, , action, category, page] = interaction.customId.split("_");
    if (!ACTIONS.includes(action as (typeof ACTIONS)[number])) {
      await interaction.deferUpdate();
      return;
    }

    const currentPage = Number(page) || 0;
    const target =
      action === "first"
        ? 0
        : action === "last"
          ? Number.MAX_SAFE_INTEGER
          : action === "previous"
            ? currentPage - 1
            : currentPage + 1;

    const card = customViewCard(client, guildDb, category, target);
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
