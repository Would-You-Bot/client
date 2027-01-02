import type { Translator } from "@would-you/content";
import type { GuildSummary } from "@would-you/events";
import type { APIUser } from "discord-api-types/v10";
import { collapsible, fields, panel, type Row, text } from "../utils/components.ts";
import { type PlaceholderName, placeholderValues } from "../utils/placeholders.ts";

export const placeholdersPanel = (
  t: Translator,
  user: APIUser,
  server: GuildSummary,
  rows: ReadonlyArray<Row> = [],
) => {
  const values = {
    ...placeholderValues(user, server, t("Placeholders.embed.question")),
    new_line: "\\n",
  };
  const section = (name: "user" | "server" | "message", placeholders: ReadonlyArray<PlaceholderName>) => ({
    label: t(`Settings.components.placeholders.${name}`),
    description: t(`Settings.components.placeholders.${name}Desc`),
    expanded: name === "user",
    children: [
      text(
        fields(
          placeholders.map((placeholder) => ({
            name: `\`{{${placeholder}}}\``,
            value: `\`${values[placeholder]}\``,
          })),
        ),
      ),
    ],
  });
  return panel({
    title: t("Placeholders.embed.title"),
    rows,
    children: [
      collapsible([
        section("user", ["user_displayname", "user_tag", "user_avatarUrl", "@mention"]),
        section("server", ["guild_name", "guild_member_count", "guild_iconUrl"]),
        section("message", ["question", "new_line"]),
      ]),
    ],
  });
};
