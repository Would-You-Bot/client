import type { ChannelMode, Guild, ReplayChannel } from "@would-you/domain";

export const SETTINGS_PAGES = ["daily", "buttons", "commands", "questions", "welcome", "utility"] as const;
export type SettingsPage = (typeof SETTINGS_PAGES)[number];

export interface SettingsState {
  readonly guild: Guild;
  readonly replayChannels: ReadonlyArray<ReplayChannel>;
  readonly channelModes: ReadonlyArray<ChannelMode>;
}
