import type { Translator } from "@would-you/content";
import type { CooldownScope } from "@would-you/domain";
import { ButtonStyle } from "discord-api-types/v10";
import { EMOJIS } from "../../constants/emojis.ts";
import type { SettingsState } from "../../types/settings.ts";
import { button, row } from "../../utils/components.ts";
import { settingsPanel, toggled } from "./layout.ts";

const scopeHint = (t: Translator, scope: CooldownScope) =>
  t(scope === "Guild" ? "Settings.embed.replayBy2" : "Settings.embed.replayBy1");

export const commandsPanel = (t: Translator, { guild }: SettingsState) =>
  settingsPanel(t, {
    title: "Settings.embed.cooldownsTitle",
    overview: t("Settings.components.commands.overviewDesc"),
    summary: [
      `${t("Settings.embed.commandType")}: ${guild.commandType}`,
      t(guild.commandType === "Command" ? "Settings.embed.commandType1" : "Settings.embed.commandType2"),
      `${t("Settings.embed.commandBy")}: ${guild.commandBy}`,
      scopeHint(t, guild.commandBy),
      `${t("Settings.embed.command")}: ${guild.commandCooldownMs / 1000}s`,
    ],
    sections: [
      {
        label: t("Settings.components.commands.options"),
        description: t("Settings.components.commands.optionsDesc"),
        children: [
          row(
            button("commandType", t("Settings.button.commandType"), ButtonStyle.Primary, {
              emoji: EMOJIS.cooldownType,
            }),
            button("commandBy", t("Settings.button.commandBy"), ButtonStyle.Primary, {
              emoji: EMOJIS.cooldownScope,
            }),
            button(
              "commandCooldown",
              t("Settings.button.commandCooldown"),
              toggled(guild.commandCooldownMs > 0),
              {
                emoji: EMOJIS.clock,
              },
            ),
          ),
        ],
      },
    ],
  });

export const buttonsPanel = (t: Translator, { guild, replayChannels }: SettingsState) => {
  const perChannel = guild.replayType === "Channels";
  const channels = [...replayChannels]
    .sort((left, right) => right.cooldownMs - left.cooldownMs)
    .map(({ channelId, cooldownMs }) => `<#${channelId}>: ${cooldownMs / 1000}s`)
    .join("\n");

  return settingsPanel(t, {
    title: "Settings.embed.cooldownsTitle",
    overview: t("Settings.components.replay.overviewDesc"),
    summary: [
      `${t("Settings.embed.replayType")}: ${guild.replayType}`,
      `${t("Settings.embed.replayBy")}: ${guild.replayBy}`,
      scopeHint(t, guild.replayBy),
      perChannel
        ? `${t("Settings.embed.replayChannels")}: ${channels || t("Settings.embed.replayChannelsNone")}`
        : `${t("Settings.embed.replayCooldown")}: ${guild.replayCooldownMs / 1000}s`,
    ],
    sections: [
      {
        label: t("Settings.components.commands.options"),
        description: t("Settings.components.commands.optionsDesc"),
        children: [
          row(
            button("replayType", t("Settings.button.replayType"), ButtonStyle.Primary, {
              emoji: EMOJIS.cooldownType,
            }),
            button("replayBy", t("Settings.button.replayBy"), ButtonStyle.Primary, {
              emoji: EMOJIS.cooldownScope,
            }),
          ),
          perChannel
            ? row(
                button("replayChannels", t("Settings.button.replayCooldown"), ButtonStyle.Primary, {
                  emoji: EMOJIS.clock,
                }),
                button(
                  "replayDeleteChannels",
                  t("Settings.button.replayDeleteChannels"),
                  ButtonStyle.Danger,
                  {
                    emoji: EMOJIS.remove,
                  },
                ),
              )
            : row(
                button(
                  "replayCooldown",
                  t("Settings.button.replayCooldown"),
                  toggled(guild.replayCooldownMs > 0),
                  {
                    emoji: EMOJIS.clock,
                  },
                ),
              ),
        ],
      },
    ],
  });
};
