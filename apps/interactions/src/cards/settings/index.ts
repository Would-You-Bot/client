import type { Translator } from "@would-you/content";
import { Guilds } from "@would-you/database";
import type { Guild } from "@would-you/domain";
import type { APIContainerComponent } from "discord-api-types/v10";
import { Effect } from "effect";
import type { SettingsPage, SettingsState } from "../../types/settings.ts";
import { buttonsPanel, commandsPanel } from "./cooldowns.ts";
import { dailyPanel } from "./daily.ts";
import { questionsPanel } from "./questions.ts";
import { utilityPanel } from "./utility.ts";
import { welcomePanel } from "./welcome.ts";

const PANELS: Readonly<Record<SettingsPage, (t: Translator, state: SettingsState) => APIContainerComponent>> =
  {
    daily: dailyPanel,
    buttons: buttonsPanel,
    commands: commandsPanel,
    questions: questionsPanel,
    welcome: welcomePanel,
    utility: utilityPanel,
  };

export const settingsPage = Effect.fn("settingsPage")(function* (
  t: Translator,
  guild: Guild,
  page: SettingsPage,
) {
  const guilds = yield* Guilds;
  const replayChannels = page === "buttons" ? yield* guilds.replayChannels(guild.guildId) : [];
  const channelModes = page === "questions" ? yield* guilds.channelModes(guild.guildId) : [];
  return PANELS[page](t, { guild, replayChannels, channelModes });
});
