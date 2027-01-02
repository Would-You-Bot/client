import type { Translator } from "@would-you/content";
import { ButtonStyle } from "discord-api-types/v10";
import { EMOJIS } from "../../constants/emojis.ts";
import type { SettingsState } from "../../types/settings.ts";
import { button, row } from "../../utils/components.ts";
import { mark, settingsPanel, toggled } from "./layout.ts";

export const utilityPanel = (t: Translator, { guild }: SettingsState) =>
  settingsPanel(t, {
    title: "Settings.embed.utilityTitle",
    overview: t("Settings.components.utility.overviewDesc"),
    summary: [
      `${t("Settings.embed.customPerm")}: ${guild.settingsRoleId === null ? ":x:" : `<@&${guild.settingsRoleId}>`}`,
      `${t("Settings.embed.username")}: ${guild.webhookName ?? ":x:"}`,
      `${t("Settings.embed.avatar")}: ${guild.webhookAvatar === null ? ":x:" : `[Image](<${guild.webhookAvatar}>)`}`,
      `${t("Settings.embed.messageStyle")}: ${t(`Settings.components.styles.${guild.messageStyle}`)}`,
      `**${t("TwoTruths.title")}**: ${mark(guild.twoTruthsEnabled)}`,
    ],
    sections: [
      {
        label: t("Settings.components.utility.permissions"),
        description: t("Settings.components.utility.permissionsDesc"),
        children: [
          row(
            button("customPerm", t("Settings.button.customPerm"), toggled(guild.settingsRoleId !== null), {
              emoji: EMOJIS.settings,
            }),
          ),
        ],
      },
      {
        label: t("Settings.components.utility.webhook"),
        description: t("Settings.components.utility.webhookDesc"),
        children: [
          row(
            button("webhookName", t("Settings.button.name"), toggled(guild.webhookName !== null), {
              emoji: EMOJIS.toggle,
            }),
            button("webhookAvatar", t("Settings.button.avatar"), toggled(guild.webhookAvatar !== null), {
              emoji: EMOJIS.text,
            }),
          ),
        ],
      },
      {
        label: t("Settings.components.utility.style"),
        description: t("Settings.components.utility.styleDesc"),
        children: [
          row(
            button("messageStyle", t("Settings.button.messageStyle"), ButtonStyle.Primary, {
              emoji: EMOJIS.settings,
            }),
          ),
        ],
      },
      {
        label: t("TwoTruths.title"),
        description: t("Settings.components.utility.twoTruthsDesc"),
        children: [row(button("twoTruths", t("Settings.button.twoTruths"), toggled(guild.twoTruthsEnabled)))],
      },
    ],
  });
