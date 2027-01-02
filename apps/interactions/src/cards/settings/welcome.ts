import type { Translator } from "@would-you/content";
import { ButtonStyle } from "discord-api-types/v10";
import { EMOJIS } from "../../constants/emojis.ts";
import type { SettingsState } from "../../types/settings.ts";
import { button, row } from "../../utils/components.ts";
import { mark, settingsPanel, toggled } from "./layout.ts";

const preview = (value: string) => {
  const line = value.replace(/\n/g, " ");
  return line.length > 100 ? `${line.slice(0, 100)}...` : line;
};

export const welcomePanel = (t: Translator, { guild }: SettingsState) => {
  const canTest = guild.welcomeEnabled && guild.welcomeChannelId !== null;
  return settingsPanel(t, {
    title: "Settings.embed.welcomeTitle",
    overview: t("Settings.components.welcome.overviewDesc"),
    summary: [
      `${t("Settings.embed.welcome")}: ${mark(guild.welcomeEnabled)}`,
      `${t("Settings.embed.welcomePing")}: ${mark(guild.welcomePing)}`,
      `${t("Settings.embed.dailyType")}: ${guild.welcomeType}`,
      `${t("Settings.embed.welcomeChannel")}: ${guild.welcomeChannelId === null ? ":x:" : `<#${guild.welcomeChannelId}>`}`,
      `${t("Settings.embed.welcomeMessage")}: ${guild.welcomeMessage === null ? ":x:" : preview(guild.welcomeMessage)}`,
    ],
    sections: [
      {
        label: t("Settings.components.welcome.delivery"),
        description: t("Settings.components.welcome.deliveryDesc"),
        children: [
          row(
            button("welcome", t("Settings.button.welcome"), toggled(guild.welcomeEnabled), {
              emoji: EMOJIS.toggle,
            }),
            button("welcomePing", t("Settings.button.welcomePing"), toggled(guild.welcomePing), {
              emoji: EMOJIS.toggle,
            }),
            button("welcomeType", t("Settings.button.dailyType"), ButtonStyle.Primary, {
              emoji: EMOJIS.type,
            }),
          ),
          row(
            button(
              "welcomeChannel",
              t("Settings.button.welcomeChannel"),
              toggled(guild.welcomeChannelId !== null, ButtonStyle.Primary),
              { emoji: EMOJIS.channel },
            ),
            button("welcomeTest", t("Settings.button.welcomeTest"), toggled(canTest, ButtonStyle.Primary), {
              emoji: EMOJIS.test,
              disabled: !canTest,
            }),
          ),
        ],
      },
      {
        label: t("Settings.components.welcome.message"),
        description: t("Settings.components.welcome.messageDesc"),
        children: [
          row(
            button(
              "welcomeMessage",
              t("Settings.button.welcomeMessage"),
              toggled(guild.welcomeMessage !== null, ButtonStyle.Primary),
              { emoji: EMOJIS.text },
            ),
            button("welcomeEmbedEdit", t("Settings.button.welcomeEmbedEdit"), ButtonStyle.Primary, {
              emoji: EMOJIS.embed,
            }),
            button("welcomePlaceholders", t("Settings.button.welcomePlaceholders"), ButtonStyle.Primary, {
              emoji: EMOJIS.text,
            }),
          ),
        ],
      },
    ],
  });
};
