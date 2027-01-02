import type { TranslationKey, Translator } from "@would-you/content";
import type { Guild } from "@would-you/domain";
import type { APIContainerComponent } from "discord-api-types/v10";
import { ButtonStyle } from "discord-api-types/v10";
import { COLORS } from "../../constants/colors.ts";
import { collapsible, overflowMenu, panel, type Row, text } from "../../utils/components.ts";

interface SettingsSection {
  readonly label: string;
  readonly description: string;
  readonly children: Parameters<typeof collapsible>[0][number]["children"];
}

interface SettingsLayout {
  readonly title: TranslationKey;
  readonly overview: string;
  readonly summary: ReadonlyArray<string>;
  readonly sections: ReadonlyArray<SettingsSection>;
  readonly quickEdit?: boolean;
}

export const mark = (enabled: boolean): string => (enabled ? ":white_check_mark:" : ":x:");

export const toggled = (
  enabled: boolean,
  style: ButtonStyle.Primary | ButtonStyle.Success = ButtonStyle.Success,
) => (enabled ? style : ButtonStyle.Secondary);

const navigation = (t: Translator, quickEdit: boolean) => {
  const page = (
    name: "daily" | "buttons" | "commands" | "questions" | "welcome" | "utility",
    emoji: string,
  ) => ({
    label: t(`Settings.components.nav.${name}`),
    description: t(`Settings.components.nav.${name}Desc`),
    customId: `settingsMenu_${name}`,
    emoji,
  });
  return overflowMenu([
    ...(quickEdit
      ? [
          {
            label: t("Settings.components.common.quickActions"),
            items: [
              {
                label: t("Settings.components.common.quickEdit"),
                description: t("Settings.components.common.quickEditDesc"),
                customId: "dailyQuickEdit",
                emoji: "✏️",
              },
            ],
          },
        ]
      : []),
    {
      label: t("Settings.components.nav.settings"),
      items: [
        page("daily", "🗓️"),
        page("buttons", "⏱️"),
        page("commands", "⌨️"),
        page("questions", "❓"),
        page("welcome", "👋"),
        page("utility", "🛠️"),
      ],
    },
  ]);
};

export const settingsPanel = (
  t: Translator,
  { overview, quickEdit = false, sections, summary, title }: SettingsLayout,
): APIContainerComponent =>
  panel({
    title: t(title),
    menu: navigation(t, quickEdit),
    footer: t("Settings.embed.footer"),
    divider: false,
    children: [
      collapsible([
        {
          label: t("Settings.components.common.overview"),
          description: overview,
          expanded: true,
          children: [text(summary.join("\n"))],
        },
        ...sections,
      ]),
    ],
  });

export const promptPanel = (description: string, rows: ReadonlyArray<Row>): APIContainerComponent =>
  panel({ description, rows });

export const permissionPanel = (t: Translator, { settingsRoleId }: Guild): APIContainerComponent =>
  panel({
    title: "Error!",
    description:
      settingsRoleId === null
        ? t("Language.embed.error")
        : t("Language.embed.errorRole", { role: `<@&${settingsRoleId}>` }),
    color: COLORS.danger,
    footer: t("Settings.embed.footer"),
  });
