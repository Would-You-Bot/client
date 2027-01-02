import type { GuildSummary } from "@would-you/events";
import type { RESTPostAPIWebhookWithTokenJSONBody } from "discord-api-types/v10";
import { COLORS } from "../constants/colors.ts";
import { TEXT_EMOJIS } from "../constants/emojis.ts";
import { LOGO_URL } from "../constants/links.ts";
import { serverIconUrl } from "../utils/images.ts";

export type ServerChange = "joined" | "left";

const badgeOf = ({ features }: GuildSummary): string =>
  features.includes("VERIFIED")
    ? TEXT_EMOJIS.verified
    : features.includes("PARTNERED")
      ? TEXT_EMOJIS.partner
      : "";

const webhookName = (name: string): string =>
  name
    .replace(/discord|everyone|clyde/gi, "")
    .trim()
    .slice(0, 80) || "Would You";

export const privateServerLog = (
  change: ServerChange,
  server: GuildSummary,
): RESTPostAPIWebhookWithTokenJSONBody => {
  const icon = serverIconUrl(server, "png");
  const badge = badgeOf(server);
  return {
    username: "Would You",
    avatar_url: LOGO_URL,
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: change === "joined" ? "→ Joined Server" : "← Left Server",
        color: COLORS[change],
        ...(icon === undefined ? {} : { thumbnail: { url: icon } }),
        fields: [
          { name: "Name", value: server.name },
          { name: "ID", value: server.id },
          { name: "Users", value: server.memberCount.toLocaleString("en-US") },
          { name: "Server Owner", value: server.ownerId },
          ...(badge === "" ? [] : [{ name: "Features", value: badge }]),
        ],
      },
    ],
  };
};

export const publicServerLog = (
  change: ServerChange,
  server: GuildSummary,
  serverCount: number,
): RESTPostAPIWebhookWithTokenJSONBody => {
  const icon = serverIconUrl(server, "webp");
  const verb = change === "joined" ? "Joined" : "Left";
  const name = [server.name, badgeOf(server)].filter((part) => part !== "").join(" ");
  return {
    content: `${TEXT_EMOJIS[change]} ${verb} ${name}. I'm now in ${serverCount.toLocaleString("en-US")} guilds.`,
    username: webhookName(server.name),
    ...(icon === undefined ? {} : { avatar_url: `${icon}?size=1024` }),
    allowed_mentions: { parse: [] },
  };
};
