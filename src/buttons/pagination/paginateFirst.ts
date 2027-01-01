import type { Button } from "../../interfaces";
import { notice, pageCard, v2 } from "../../util/Components";
import {
  findPaginator,
  paginationRow,
  resetPaginatorTimeout,
} from "../../util/pagination";

const button: Button = {
  name: "paginateFirst",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const found = findPaginator(client, interaction);

    if (!found) {
      await interaction.reply(
        v2(
          notice(
            client.translation.get(guildDb?.language, "wyCustom.error.issue"),
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    const { paginate, key } = found;
    if (paginate.pages.length === 1) {
      await interaction.reply(
        v2(
          notice(
            client.translation.get(guildDb?.language, "wyCustom.error.noPages"),
            "warning",
          ),
          true,
        ),
      );
      return;
    }

    resetPaginatorTimeout(client, key!, paginate);
    paginate.page = 0;
    const total = paginate.pages.length;

    await interaction.update(
      v2(pageCard(paginate.pages[0], 0, total, [paginationRow(0, total)])),
    );
  },
};

export default button;
