import type { TranslationKey, Translator } from "@would-you/content";
import type { Language } from "@would-you/domain";
import type { APIApplicationCommand, Locale } from "discord-api-types/v10";
import { COLORS } from "../constants/colors.ts";
import { EMOJIS } from "../constants/emojis.ts";
import { INVITE_URL, PREMIUM_URL, SUPPORT_URL, VOTE_URL, WEBSITE_URL } from "../constants/links.ts";
import { button, linkButton, overflowMenu, panel, row } from "../utils/components.ts";

const MENTIONED_COMMANDS = [
  "wouldyourather",
  "neverhaveiever",
  "whatwouldyoudo",
  "higherlower",
  "truth",
  "dare",
  "privacy",
] as const;

const DISCORD_LOCALES: Readonly<Record<Language, `${Locale}`>> = {
  en_EN: "en-US",
  de_DE: "de",
  es_ES: "es-ES",
  fr_FR: "fr",
  it_IT: "it",
};

export const helpPanel = (t: Translator, commands: ReadonlyArray<APIApplicationCommand>) => {
  const ids = Object.fromEntries(
    MENTIONED_COMMANDS.map((name) => [name, commands.find((command) => command.name === name)?.id ?? "0"]),
  );
  const link = (key: TranslationKey, url: string, emoji: string) => ({ label: t(key), url, emoji });
  return panel({
    title: "Would You - Help",
    description: t("Help.embed.description", ids),
    color: COLORS.neutral,
    footer: "discord.gg/vMyXAxEznS",
    rows: [
      row(
        linkButton(t("Help.button.invite"), INVITE_URL, EMOJIS.logo),
        button("viewCommands", t("Help.button.commands"), undefined, { emoji: "➡️" }),
      ),
      row(
        overflowMenu([
          {
            label: t("Settings.components.help.links"),
            items: [
              link("Settings.components.help.website", WEBSITE_URL, "🌐"),
              link("Settings.components.help.support", SUPPORT_URL, "💬"),
              link("Settings.components.help.vote", VOTE_URL, "🗳️"),
              link("Settings.components.help.premium", PREMIUM_URL, "👑"),
            ],
          },
        ]),
      ),
    ],
  });
};

export const commandListPanel = (
  t: Translator,
  language: Language,
  commands: ReadonlyArray<APIApplicationCommand>,
) =>
  panel({
    title: "Would You - Commands",
    description: commands
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .map(
        ({ description, description_localizations: localized, id, name }) =>
          `</${name}:${id}> - ${localized?.[DISCORD_LOCALES[language]] ?? description}`,
      )
      .join("\n"),
    color: COLORS.neutral,
    rows: [
      row(
        linkButton(t("Help.button.discord"), SUPPORT_URL, "💫"),
        linkButton(t("Help.button.invite"), INVITE_URL, EMOJIS.logo),
        button("viewHelp", t("Help.button.help"), undefined, { emoji: "⬅️" }),
      ),
    ],
  });
