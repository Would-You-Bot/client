import type { Button } from "../../interfaces";
import { notice, pageCard, v2 } from "../../util/Components";
import {
  findPaginator,
  loadLeaderboardPage,
  paginationRow,
  resetPaginatorTimeout,
} from "../../util/pagination";

const button: Button = {
  name: "paginateNext",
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

    const { paginate, type, key } = found;
    const total = paginate.pages.length;
    if (total === 1) {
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
    const index = Math.min(paginate.page + 1, total - 1);
    if (type === "leaderboard") {
      await loadLeaderboardPage(client, guildDb, paginate, index);
    }
    paginate.page = index;

    await interaction.update(
      v2(pageCard(paginate.pages[index], index, total, [paginationRow(index, total)])),
    );
  },
};

export default button;
