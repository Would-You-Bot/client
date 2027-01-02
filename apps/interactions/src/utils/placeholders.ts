import type { GuildSummary } from "@would-you/events";
import type { APIUser } from "discord-api-types/v10";
import { DEFAULT_AVATAR_URL } from "../constants/links.ts";
import { avatarUrl, serverIconUrl } from "./images.ts";

const PLACEHOLDERS = [
  "user_displayname",
  "user_tag",
  "user_avatarUrl",
  "@mention",
  "guild_name",
  "guild_member_count",
  "guild_iconUrl",
  "question",
  "new_line",
] as const;
export type PlaceholderName = (typeof PLACEHOLDERS)[number];
export type PlaceholderValues = Readonly<Record<PlaceholderName, string>>;

const PATTERN = new RegExp(`{{(${PLACEHOLDERS.join("|")})}}`, "g");

export const SAMPLE_VALUES: PlaceholderValues = {
  user_displayname: "User",
  user_tag: "user",
  user_avatarUrl: DEFAULT_AVATAR_URL,
  "@mention": "@User",
  guild_name: "Server",
  guild_member_count: "100",
  guild_iconUrl: DEFAULT_AVATAR_URL,
  question: "Would you rather...?",
  new_line: "\n",
};

export const placeholderValues = (
  user: APIUser,
  server: GuildSummary,
  question: string,
): PlaceholderValues => ({
  user_displayname: user.global_name ?? user.username,
  user_tag: user.username,
  user_avatarUrl: avatarUrl(user),
  "@mention": `<@${user.id}>`,
  guild_name: server.name,
  guild_member_count: String(server.memberCount),
  guild_iconUrl: serverIconUrl(server) ?? DEFAULT_AVATAR_URL,
  question,
  new_line: "\n",
});

export const fillPlaceholders = (template: string, values: PlaceholderValues): string =>
  template.replace(PATTERN, (_, name: PlaceholderName) => values[name]);
