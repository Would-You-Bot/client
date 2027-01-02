import type { Guild } from "@would-you/domain";
import { ButtonStyle } from "discord-api-types/v10";
import { EMOJIS } from "../constants/emojis.ts";
import { button } from "./components.ts";

export const replaysDisabled = (guild: Guild | null): boolean => guild !== null && !guild.replayEnabled;

export const replayButton = (guild: Guild | null, customId: string, label: string) =>
  button(customId, label, ButtonStyle.Primary, { emoji: EMOJIS.replay, disabled: replaysDisabled(guild) });
