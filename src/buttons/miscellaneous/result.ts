import { MessageFlags } from "discord.js";
import type { Button } from "../../interfaces";
import { notice, v2 } from "../../util/Components";
import {
  parseResultView,
  resultViewCard,
} from "../../util/Functions/resultView";

const NAV_ACTIONS = ["first", "previous", "next", "last"] as const;

function parseCustomId(customId: string) {
  const parts = customId.split("_");
  if (parts[0] !== "result") return null;

  if (parts.length === 2 && parts[1]) {
    return {
      action: "open" as const,
      voteId: parts[1],
      view: "overview" as const,
      page: 0,
    };
  }

  const action = parts[1];
  if (action === "select" && parts[2]) {
    return {
      action: "select" as const,
      voteId: parts[2],
      view: "overview" as const,
      page: 0,
    };
  }
  if (action === "refresh" && parts[2]) {
    return {
      action: "refresh" as const,
      voteId: parts[2],
      view: parseResultView(parts[3]),
      page: Math.max(0, Number(parts[4]) || 0),
    };
  }
  if (
    action === "nav" &&
    NAV_ACTIONS.includes(parts[2] as (typeof NAV_ACTIONS)[number]) &&
    parts[3]
  ) {
    return {
      action: "nav" as const,
      nav: parts[2] as (typeof NAV_ACTIONS)[number],
      voteId: parts[3],
      view: parseResultView(parts[4]),
      page: Math.max(0, Number(parts[5]) || 0),
    };
  }

  return null;
}

const button: Button = {
  name: "result",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    const parsed = parseCustomId(interaction.customId);
    if (!parsed) {
      await interaction.deferUpdate();
      return;
    }

    const isInitial = parsed.action === "open";
    if (isInitial) {
      const legacy = client.paginate.get(`${interaction.user.id}-reference`);
      if (legacy) {
        clearTimeout(legacy.timeout);
        client.paginate.delete(`${interaction.user.id}-reference`);
      }
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } else {
      await interaction.deferUpdate();
    }

    let view = parsed.view;
    let page = parsed.page;

    if (parsed.action === "select") {
      const values = (interaction as any).values;
      view = parseResultView(Array.isArray(values) ? values[0] : undefined);
      page = 0;
    } else if (parsed.action === "nav") {
      if (parsed.nav === "first") page = 0;
      else if (parsed.nav === "last") page = Number.MAX_SAFE_INTEGER;
      else if (parsed.nav === "previous") page = parsed.page - 1;
      else page = parsed.page + 1;
    }

    const card = await resultViewCard(
      client,
      guildDb,
      parsed.voteId,
      view,
      page,
    );

    if (!card) {
      await interaction.editReply(
        v2(
          notice(
            client.translation.get(
              guildDb?.language,
              "Voting.VotingResultsError",
            ),
            "danger",
          ),
        ),
      );
      return;
    }

    await interaction.editReply(v2(card));
  },
};

export default button;
