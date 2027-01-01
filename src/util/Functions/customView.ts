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

const CATEGORIES = [
  {
    type: "wouldyourather",
    descKey: "wyCustom.success.paginator.descCatWYR",
    labelKey: "wyCustom.success.paginator.catWYR",
  },
  {
    type: "neverhaveiever",
    descKey: "wyCustom.success.paginator.descCatNHIE",
    labelKey: "wyCustom.success.paginator.catNHIE",
  },
  {
    type: "wwyd",
    descKey: "wyCustom.success.paginator.descCatWWYD",
    labelKey: "wyCustom.success.paginator.catWWYD",
  },
  {
    type: "truth",
    descKey: "wyCustom.success.paginator.descCatTRUTH",
    labelKey: "wyCustom.success.paginator.catTRUTH",
  },
  {
    type: "dare",
    descKey: "wyCustom.success.paginator.descCatDARE",
    labelKey: "wyCustom.success.paginator.catDARE",
  },
  {
    type: "topic",
    descKey: "wyCustom.success.paginator.descCatTOPIC",
    labelKey: "wyCustom.success.paginator.catTOPIC",
  },
] as const;

export type CustomViewCategory = "all" | (typeof CATEGORIES)[number]["type"];

export function parseCustomViewCategory(
  value: string | null | undefined,
): CustomViewCategory {
  if (value === "all") return "all";
  const match = CATEGORIES.find((category) => category.type === value);
  return match ? match.type : "all";
}

interface CustomViewPage {
  category: (typeof CATEGORIES)[number]["type"];
  entries: string[];
}

const PAGE_SIZE = 5;
const MAX_PAGE_LENGTH = 3000;
const MAX_QUESTION_LENGTH = 2800;

function formatEntry(question: string, id: string, number: number) {
  const display =
    question.length > MAX_QUESTION_LENGTH
      ? `${question.slice(0, MAX_QUESTION_LENGTH)}…`
      : question;
  return `**${number}.** ${display}\n-# ID: \`${id}\``;
}

function addCategoryPages(
  pages: CustomViewPage[],
  category: CustomViewPage["category"],
  messages: IGuildModel["customMessages"],
) {
  let entries: string[] = [];
  let length = 0;
  let number = 0;

  const flush = () => {
    if (!entries.length) return;
    pages.push({ category, entries });
    entries = [];
    length = 0;
  };

  for (const message of messages) {
    number += 1;
    const entry = formatEntry(message.question, message.id, number);
    if (
      entries.length >= PAGE_SIZE ||
      (entries.length > 0 && length + entry.length + 2 > MAX_PAGE_LENGTH)
    ) {
      flush();
    }
    entries.push(entry);
    length += entry.length + 2;
  }

  flush();
}

export function customViewCard(
  client: WouldYou,
  guildDb: IGuildModel | any,
  category: string | null | undefined,
  page: number,
): ContainerBuilder | null {
  const t = (key: string, data?: Record<string, any>) =>
    client.translation.get(guildDb?.language, key, data);

  const messages: IGuildModel["customMessages"] =
    guildDb?.customMessages ?? [];
  const pages: CustomViewPage[] = [];
  const counts = new Map<string, number>();

  for (const categoryInfo of CATEGORIES) {
    const entries = messages.filter(
      (message) => message.type === categoryInfo.type,
    );
    counts.set(categoryInfo.type, entries.length);
    if (entries.length) addCategoryPages(pages, categoryInfo.type, entries);
  }

  if (!pages.length) return null;

  const selected = parseCustomViewCategory(category);
  const filtered =
    selected === "all"
      ? pages
      : pages.filter((item) => item.category === selected);
  const visiblePages = filtered.length ? filtered : pages;
  const activeCategory: CustomViewCategory = filtered.length ? selected : "all";
  const total = visiblePages.length;
  const index = Math.min(Math.max(Math.trunc(page) || 0, 0), total - 1);
  const current = visiblePages[index];
  const categoryInfo = CATEGORIES.find(
    (item) => item.type === current.category,
  )!;
  const totalMessages = [...counts.values()].reduce(
    (sum, count) => sum + count,
    0,
  );

  const select = new StringSelectMenuBuilder()
    .setCustomId("wycustom_view_select")
    .setPlaceholder(t("wyCustom.success.paginator.selectPlaceholder"))
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(
          `${t("wyCustom.success.paginator.all")} (${totalMessages})`,
        )
        .setValue("all")
        .setDefault(activeCategory === "all"),
      ...CATEGORIES.filter(
        (info) => (counts.get(info.type) ?? 0) > 0,
      ).map((info) =>
        new StringSelectMenuOptionBuilder()
          .setLabel(`${t(info.labelKey)} (${counts.get(info.type) ?? 0})`)
          .setValue(info.type)
          .setDefault(activeCategory === info.type),
      ),
    );

  const navButton = (
    action: string,
    labelKey: string,
    emoji: string,
    disabled: boolean,
  ) =>
    new ButtonBuilder()
      .setCustomId(`wycustom_view_${action}_${activeCategory}_${index}`)
      .setLabel(t(labelKey))
      .setEmoji(emoji)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(disabled);

  const atStart = index <= 0;
  const atEnd = index >= total - 1;

  const selectRow =
    new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      select,
    );
  const navRow =
    new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      navButton("first", "wyCustom.success.paginator.first", "⏪", atStart),
      navButton(
        "previous",
        "wyCustom.success.paginator.previous",
        "◀️",
        atStart,
      ),
      navButton("next", "wyCustom.success.paginator.next", "▶️", atEnd),
      navButton("last", "wyCustom.success.paginator.last", "⏩", atEnd),
    );

  return panel({
    title: t("wyCustom.success.paginator.title"),
    description: `${t(categoryInfo.descKey)}\n\n${current.entries.join("\n\n")}`,
    color: Colors.brand,
    footer: `Would You • ${t("wyCustom.success.paginator.page", {
      current: index + 1,
      total,
    })}`,
    rows: [selectRow, navRow],
  });
}
