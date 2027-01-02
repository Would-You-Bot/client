import type { Translator } from "@would-you/content";
import type { APIApplicationCommand } from "discord-api-types/v10";
import {
  GUIDE_COMMANDS,
  GUIDE_EMOJIS,
  GUIDE_PAGES,
  GUIDE_SECTIONS,
  type GuidePage,
} from "../constants/guide.ts";
import { GUIDE_IMAGE_URL } from "../constants/links.ts";
import { commandIds } from "../utils/command-ids.ts";
import { button, collapsible, overflowMenu, panel, row, text } from "../utils/components.ts";
import { PAGE_EMOJIS } from "../utils/paging.ts";

const navigation = (t: Translator) =>
  overflowMenu([
    {
      label: t("Guide.menu"),
      items: GUIDE_PAGES.map((page) => ({
        label: t(`Guide.pages.${page}.title`),
        description: t(`Guide.pages.${page}.menu`),
        customId: `guideMenu_${page}`,
        emoji: GUIDE_EMOJIS[page],
      })),
    },
  ]);

const turnPage = (t: Translator, action: "previous" | "next", target: GuidePage | undefined) =>
  button(`guide_${target ?? action}`, t(action === "next" ? "Guide.next" : "Guide.back"), undefined, {
    emoji: PAGE_EMOJIS[action],
    disabled: target === undefined,
  });

export const guidePanel = (
  t: Translator,
  page: GuidePage,
  commands: ReadonlyArray<APIApplicationCommand>,
) => {
  const index = GUIDE_PAGES.indexOf(page);
  const ids = commandIds(commands, GUIDE_COMMANDS);
  return panel({
    title: `${GUIDE_EMOJIS[page]} ${t(`Guide.pages.${page}.title`)}`,
    description: t(`Guide.pages.${page}.description`),
    menu: navigation(t),
    image: page === "tips" ? GUIDE_IMAGE_URL : undefined,
    footer: t("Guide.footer", { page: index + 1, count: GUIDE_PAGES.length }),
    divider: false,
    children: [
      collapsible(
        GUIDE_SECTIONS.map((section) => ({
          label: t(`Guide.pages.${page}.sections.${section}.label`),
          description: t(`Guide.pages.${page}.sections.${section}.hint`),
          expanded: section === 1,
          children: [text(t(`Guide.pages.${page}.sections.${section}.text`, ids))],
        })),
      ),
    ],
    rows: [row(turnPage(t, "previous", GUIDE_PAGES[index - 1]), turnPage(t, "next", GUIDE_PAGES[index + 1]))],
  });
};
