import type { Translator } from "@would-you/content";
import { ButtonStyle } from "discord-api-types/v10";
import { EMOJIS } from "../../constants/emojis.ts";
import type { SettingsState } from "../../types/settings.ts";
import { button, row } from "../../utils/components.ts";
import { mark, settingsPanel, toggled } from "./layout.ts";

export const dailyPanel = (t: Translator, { guild }: SettingsState) =>
  settingsPanel(t, {
    title: "Settings.embed.dailyTitle",
    overview: t("Settings.components.daily.overviewDesc"),
    quickEdit: true,
    summary: [
      `${t("Settings.embed.dailyChannel")}: ${guild.dailyChannelId === null ? ":x:" : `<#${guild.dailyChannelId}>`}`,
      `${t("Settings.embed.dailyRole")}: ${guild.dailyRoleId === null ? ":x:" : `<@&${guild.dailyRoleId}>`}`,
      `${t("Settings.embed.dailyType")}: ${guild.questionMode}`,
      `${t("Settings.embed.dailyTimezone")}: ${guild.dailyTimezone}`,
      `${t("Settings.embed.dailyInterval")}: ${guild.dailyTime}`,
      `${t("Settings.embed.dailyThread")}: ${mark(guild.dailyThread)}`,
      `${t("Settings.embed.autoPin")}: ${mark(guild.dailyAutoPin)}`,
      `${t("Settings.embed.dailyMsg")}: ${mark(guild.dailyEnabled)}`,
    ],
    sections: [
      {
        label: t("Settings.components.daily.channelType"),
        description: t("Settings.components.daily.channelTypeDesc"),
        children: [
          row(
            button(
              "dailyChannel",
              t("Settings.button.dailyChannel"),
              toggled(guild.dailyChannelId !== null, ButtonStyle.Primary),
              { emoji: EMOJIS.channel },
            ),
            button(
              "dailyRole",
              t("Settings.button.dailyRole"),
              toggled(guild.dailyRoleId !== null, ButtonStyle.Primary),
              { emoji: EMOJIS.role },
            ),
            button("dailyType", t("Settings.button.dailyType"), ButtonStyle.Primary, { emoji: EMOJIS.type }),
            button("dailyQuestionType", t("Settings.button.dailyQuestionType"), ButtonStyle.Primary, {
              emoji: EMOJIS.type,
            }),
          ),
        ],
      },
      {
        label: t("Settings.components.daily.schedule"),
        description: t("Settings.components.daily.scheduleDesc", {
          timezone: guild.dailyTimezone,
          interval: guild.dailyTime,
          days:
            guild.dailyExcludedDays.length === 0
              ? t("Settings.components.common.daysAll")
              : guild.dailyExcludedDays.map((day) => day + 1).join(", "),
        }),
        children: [
          row(
            button("dailyTimezone", t("Settings.button.dailyTimezone"), ButtonStyle.Success, {
              emoji: EMOJIS.timezone,
            }),
            button("dailyInterval", t("Settings.button.dailyInterval"), ButtonStyle.Success, {
              emoji: EMOJIS.clock,
            }),
            button("daySelection", t("Settings.button.daySelect"), ButtonStyle.Success, {
              emoji: EMOJIS.calendar,
            }),
          ),
        ],
      },
      {
        label: t("Settings.components.daily.toggles"),
        description: t("Settings.components.daily.togglesDesc"),
        children: [
          row(
            button("dailyThread", t("Settings.button.dailyThread"), toggled(guild.dailyThread), {
              emoji: EMOJIS.thread,
            }),
            button("autoPin", t("Settings.button.autoPin"), toggled(guild.dailyAutoPin), {
              emoji: EMOJIS.pin,
            }),
            button("dailyMsg", t("Settings.button.dailyMsg"), toggled(guild.dailyEnabled), {
              emoji: EMOJIS.toggle,
            }),
          ),
        ],
      },
    ],
  });
