import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ContainerBuilder,
  type MessageActionRowComponentBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import { Colors, panel } from "../Components";
import type { IGuildModel } from "../Models/guildModel";
import type WouldYou from "../wouldYou";

const PAGE_SIZE = 10;
const MAX_QUESTION_LENGTH = 280;

export type ResultView = "overview" | "op_one" | "op_two";

export function parseResultView(
  value: string | null | undefined,
): ResultView {
  if (value === "op_one" || value === "op_two") return value;
  return "overview";
}

function progressBar(percent: number) {
  const filled = Math.max(0, Math.min(10, Math.round(percent / 10)));
  return `${"█".repeat(filled)}${"░".repeat(10 - filled)}`;
}

function truncate(value: string, maxLength: number) {
  const cleaned = value.replace(/\s+/g, " ").trim();
  return cleaned.length > maxLength
    ? `${cleaned.slice(0, maxLength - 1)}…`
    : cleaned;
}

function labelsForType(
  t: (key: string, data?: Record<string, any>) => string,
  type: string,
) {
  const isNhie = type === "neverhaveiever";
  return {
    op_one: t(isNhie ? "Voting.Results.have" : "Voting.Results.option1"),
    op_two: t(isNhie ? "Voting.Results.haveNot" : "Voting.Results.option2"),
  };
}

export async function resultViewCard(
  client: WouldYou,
  guildDb: IGuildModel | any,
  voteId: string,
  viewValue: string | null | undefined,
  pageValue: number,
): Promise<ContainerBuilder | null> {
  const language = guildDb?.language ?? "en_EN";
  const t = (key: string, data?: Record<string, any>) =>
    client.translation.get(language, key, data);
  const voteWord = (count: number) =>
    t(count === 1 ? "Voting.Results.vote" : "Voting.Results.votes");

  const results = await client.voting.getVotingResults(voteId, (type) =>
    labelsForType(t, type),
  );
  if (!results) return null;

  const labels = labelsForType(t, results.type);
  const view = parseResultView(viewValue);
  const total = results.all_votes;
  const countOne = results.option_1;
  const countTwo = results.option_2;
  const percentOne = total > 0 ? Math.round((countOne / total) * 100) : 0;
  const percentTwo = total > 0 ? 100 - percentOne : 0;
  const question = results.question
    ? truncate(results.question, MAX_QUESTION_LENGTH)
    : null;

  const select = new StringSelectMenuBuilder()
    .setCustomId(`result_select_${voteId}`)
    .setPlaceholder(t("Voting.Results.selectPlaceholder"))
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(`${t("Voting.Results.overview")} (${total})`)
        .setValue("overview")
        .setDefault(view === "overview"),
      new StringSelectMenuOptionBuilder()
        .setLabel(`${labels.op_one} (${countOne})`)
        .setValue("op_one")
        .setDefault(view === "op_one"),
      new StringSelectMenuOptionBuilder()
        .setLabel(`${labels.op_two} (${countTwo})`)
        .setValue("op_two")
        .setDefault(view === "op_two"),
    );

  const selectRow =
    new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      select,
    );

  let description: string;
  let color: number = Colors.brand;
  let footer = "Would You";
  let image: string | undefined;
  let index = 0;
  let totalPages = 1;

  if (view === "overview") {
    const lines: string[] = [];
    if (question) lines.push(`> ${question}`);
    lines.push(
      `**${t("Voting.Results.totalVotes", { count: total })}**`,
    );

    if (total === 0) {
      lines.push("", t("Voting.Results.noVotes"));
    } else {
      lines.push(
        "",
        `**${labels.op_one}:** ${countOne} ${voteWord(countOne)} (${percentOne}%)\n${progressBar(percentOne)}`,
        `**${labels.op_two}:** ${countTwo} ${voteWord(countTwo)} (${percentTwo}%)\n${progressBar(percentTwo)}`,
        "",
        countOne === countTwo
          ? `**${t("Voting.Results.tie")}**`
          : t("Voting.Results.leading", {
              option: `**${countOne > countTwo ? labels.op_one : labels.op_two}**`,
            }),
      );
    }

    description = lines.join("\n");
    image = total > 0 ? results.chart : undefined;
  } else {
    const ids =
      view === "op_one"
        ? results.votes.op_one ?? []
        : results.votes.op_two ?? [];
    const label = view === "op_one" ? labels.op_one : labels.op_two;
    const percent = view === "op_one" ? percentOne : percentTwo;

    totalPages = Math.max(1, Math.ceil(ids.length / PAGE_SIZE));
    index = Math.min(
      Math.max(Math.trunc(pageValue) || 0, 0),
      totalPages - 1,
    );
    const pageIds = ids.slice(
      index * PAGE_SIZE,
      index * PAGE_SIZE + PAGE_SIZE,
    );

    const entries = await Promise.all(
      pageIds.map(async (id: string, offset: number) => {
        const user = await client.database.getUser(id, true);
        const display = user?.votePrivacy
          ? `*${t("Voting.Results.anonymous")}*`
          : `<@${id}> (\`${id}\`)`;
        return `${index * PAGE_SIZE + offset + 1}. ${display}`;
      }),
    );

    const lines = [
      `### ${label}`,
      `**${ids.length} ${voteWord(ids.length)}** (${percent}%)`,
      "",
      entries.length > 0
        ? entries.join("\n")
        : t("Voting.Results.noVoters"),
    ];

    description = lines.join("\n");
    color = view === "op_one" ? Colors.brand : Colors.red;
    footer = `Would You • ${t("Voting.Results.page", {
      current: index + 1,
      total: totalPages,
    })}`;
  }

  const refresh = new ButtonBuilder()
    .setCustomId(`result_refresh_${voteId}_${view}_${index}`)
    .setLabel(t("Voting.Results.refresh"))
    .setEmoji("🔄")
    .setStyle(ButtonStyle.Secondary);

  const actionButtons: ButtonBuilder[] = [refresh];
  if (view !== "overview" && totalPages > 1) {
    const atStart = index <= 0;
    const atEnd = index >= totalPages - 1;
    const navButton = (
      action: string,
      labelKey: string,
      emoji: string,
      disabled: boolean,
    ) =>
      new ButtonBuilder()
        .setCustomId(`result_nav_${action}_${voteId}_${view}_${index}`)
        .setLabel(t(labelKey))
        .setEmoji(emoji)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(disabled);

    actionButtons.push(
      navButton("first", "Voting.Results.first", "⏪", atStart),
      navButton("previous", "Voting.Results.previous", "◀️", atStart),
      navButton("next", "Voting.Results.next", "▶️", atEnd),
      navButton("last", "Voting.Results.last", "⏩", atEnd),
    );
  }

  const actionRow =
    new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      ...actionButtons,
    );

  return panel({
    title: t("Voting.Results.title"),
    description,
    color,
    image,
    footer,
    timestamp: true,
    rows: [selectRow, actionRow],
  });
}
