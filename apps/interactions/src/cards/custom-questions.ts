import type { Translator } from "@would-you/content";
import type { CustomQuestion, QuestionType } from "@would-you/domain";
import { type APIContainerComponent, ButtonStyle } from "discord-api-types/v10";
import { COLORS } from "../constants/colors.ts";
import { PREMIUM_URL } from "../constants/links.ts";
import { button, linkButton, panel, row, stringSelect } from "../utils/components.ts";

const CATEGORIES = [
  { type: "wouldyourather", key: "WYR" },
  { type: "neverhaveiever", key: "NHIE" },
  { type: "wwyd", key: "WWYD" },
  { type: "truth", key: "TRUTH" },
  { type: "dare", key: "DARE" },
  { type: "topic", key: "TOPIC" },
] as const satisfies ReadonlyArray<{ type: QuestionType; key: string }>;

const PAGE_SIZE = 5;
const MAX_PAGE_LENGTH = 3000;

interface ViewPage {
  readonly category: (typeof CATEGORIES)[number];
  readonly entries: ReadonlyArray<string>;
}

const paginate = (category: ViewPage["category"], questions: ReadonlyArray<CustomQuestion>): ViewPage[] => {
  const pages: string[][] = [];
  questions.forEach(({ id, question }, index) => {
    const entry = `**${index + 1}.** ${question.slice(0, 2800)}\n-# ID: \`${id}\``;
    const current = pages.at(-1);
    const length = current?.reduce((total, line) => total + line.length + 2, 0) ?? 0;
    if (current === undefined || current.length >= PAGE_SIZE || length + entry.length > MAX_PAGE_LENGTH) {
      pages.push([entry]);
    } else {
      current.push(entry);
    }
  });
  return pages.map((entries) => ({ category, entries }));
};

export const customQuestionsPanel = (
  t: Translator,
  questions: ReadonlyArray<CustomQuestion>,
  category: string | null,
  page: number,
): APIContainerComponent | null => {
  const groups = CATEGORIES.map((info) => ({
    info,
    questions: questions.filter(({ type }) => type === info.type),
  })).filter((group) => group.questions.length > 0);
  const selected = groups.find(({ info }) => info.type === category);
  const pages = (selected === undefined ? groups : [selected]).flatMap((group) =>
    paginate(group.info, group.questions),
  );
  const index = Math.min(Math.max(Math.trunc(page) || 0, 0), pages.length - 1);
  const current = pages[index];
  if (current === undefined) return null;

  const active = selected?.info.type ?? "all";
  const navigate = (action: "first" | "previous" | "next" | "last", emoji: string, disabled: boolean) =>
    button(
      `wycustom_view_${action}_${active}_${index}`,
      t(`wyCustom.success.paginator.${action}`),
      ButtonStyle.Secondary,
      { emoji, disabled },
    );
  return panel({
    title: t("wyCustom.success.paginator.title"),
    description: `${t(`wyCustom.success.paginator.descCat${current.category.key}`)}\n\n${current.entries.join("\n\n")}`,
    footer: `Would You • ${t("wyCustom.success.paginator.page", { current: index + 1, total: pages.length })}`,
    rows: [
      row(
        stringSelect(
          "wycustom_view_select",
          [
            {
              label: `${t("wyCustom.success.paginator.all")} (${questions.length})`,
              value: "all",
              default: active === "all",
            },
            ...groups.map(({ info, questions: group }) => ({
              label: `${t(`wyCustom.success.paginator.cat${info.key}`)} (${group.length})`,
              value: info.type,
              default: active === info.type,
            })),
          ],
          { placeholder: t("wyCustom.success.paginator.selectPlaceholder") },
        ),
      ),
      row(
        navigate("first", "⏪", index === 0),
        navigate("previous", "◀️", index === 0),
        navigate("next", "▶️", index === pages.length - 1),
        navigate("last", "⏩", index === pages.length - 1),
      ),
    ],
  });
};

const typeLabel = (t: Translator, type: QuestionType): string =>
  t(
    type === "wouldyourather"
      ? "wyCustom.success.embedAdd.descWYR"
      : type === "wwyd"
        ? "wyCustom.success.embedAdd.descWWYD"
        : "wyCustom.success.embedAdd.descNHIE",
  );

type AddedState = "added" | "suggested" | "reworded" | "kept";

export const addedQuestionPanel = (
  t: Translator,
  { id, question, type }: Pick<CustomQuestion, "id" | "question" | "type">,
  state: AddedState,
): APIContainerComponent => {
  const introduction =
    state === "suggested"
      ? t("wyCustom.success.embedAdd.descAccept", { type: typeLabel(t, type) })
      : state === "reworded"
        ? t("wyCustom.success.embedAdd.success", { type: typeLabel(t, type) })
        : "";
  return panel({
    title: t("wyCustom.success.embedAdd.title"),
    description: [
      introduction,
      `**${t("wyCustom.success.embedAdd.descID")}**: ${id}\n**${t("wyCustom.success.embedAdd.descCat")}**: ${type}`,
      `**${t("wyCustom.success.embedAdd.descCont")}**: \`${question}\``,
    ]
      .filter((part) => part !== "")
      .join("\n\n"),
    footer: "Would You",
    rows:
      state === "suggested"
        ? [
            row(
              button(`wycustom_add-${id}`, "Add", ButtonStyle.Primary),
              button(`wycustom_remove-${id}`, "Don't Add"),
            ),
          ]
        : [],
  });
};

export const limitPanel = (t: Translator, types: ReadonlyArray<QuestionType>, partial: boolean) =>
  panel({
    description: [
      `:x: ${t("wyCustom.error.limit", { type: types.map((type) => `\`${type}\``).join(", ") })}`,
      ...(partial ? [t("wyCustom.error.addToLimit")] : []),
    ].join("\n\n"),
    color: COLORS.danger,
    rows: [row(linkButton("Premium", PREMIUM_URL))],
  });

export const removeAllPanel = (t: Translator, state: "title" | "accept" | "decline") =>
  panel({
    title: t(`wyCustom.success.embedRemoveAll.${state}`),
    footer: "Would You",
    rows:
      state === "title"
        ? [
            row(
              button("wycustom_accept", "Accept", ButtonStyle.Danger),
              button("wycustom_decline", "Decline"),
            ),
          ]
        : [],
  });
