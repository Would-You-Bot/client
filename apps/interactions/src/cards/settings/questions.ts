import type { Translator } from "@would-you/content";
import { ButtonStyle } from "discord-api-types/v10";
import type { SettingsState } from "../../types/settings.ts";
import { button, row, text } from "../../utils/components.ts";
import { mark, settingsPanel, toggled } from "./layout.ts";

export const questionsPanel = (t: Translator, { channelModes, guild }: SettingsState) =>
  settingsPanel(t, {
    title: "Settings.embed.questionTitle",
    overview: t("Settings.components.questions.overviewDesc"),
    summary: [
      `${t("Settings.embed.globalType")} ${guild.questionMode}`,
      `${t("Settings.embed.wyrSplit")} ${mark(guild.wyrSplit)}`,
      t("Settings.embed.channelType"),
      channelModes.map(({ channelId, questionMode }) => `<#${channelId}>: ${questionMode}`).join("\n") ||
        t("Settings.embed.noChannel"),
    ],
    sections: [
      {
        label: t("Settings.components.questions.global"),
        description: t("Settings.components.questions.globalDesc"),
        children: [row(button("customTypes", t("Settings.button.globalType"), ButtonStyle.Primary))],
      },
      {
        label: t("Settings.components.questions.perChannel"),
        description: t("Settings.components.questions.perChannelDesc"),
        children: [row(button("setPerChannel", t("Settings.button.channelType")))],
      },
      {
        label: t("Settings.components.questions.rather"),
        description: t("Settings.components.questions.ratherDesc"),
        children: [
          text(t("Settings.components.questions.ratherExperimental")),
          row(button("wyrSplit", t("Settings.button.wyrSplit"), toggled(guild.wyrSplit))),
        ],
      },
    ],
  });
