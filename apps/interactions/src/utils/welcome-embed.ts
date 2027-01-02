import type { WelcomeEmbed } from "@would-you/domain";
import type { APIEmbed } from "discord-api-types/v10";
import { COLORS } from "../constants/colors.ts";
import { WELCOME_EMBED_RULES, type WelcomeEmbedField } from "../constants/welcome.ts";
import { fillPlaceholders, type PlaceholderValues } from "./placeholders.ts";

const IMAGE_PLACEHOLDERS: ReadonlyArray<string> = ["{{user_avatarUrl}}", "{{guild_iconUrl}}"];
const MIN_LENGTH = 3;

const isWebUrl = (value: string): boolean => /^https?:\/\//i.test(value) && URL.canParse(value);

export const embedColor = (color: string | null): number =>
  color !== null && /^#[0-9a-f]{6}$/i.test(color) ? Number.parseInt(color.slice(1), 16) : COLORS.brand;

export const welcomeFieldProblem = (field: WelcomeEmbedField, value: string): string | null => {
  const { kind, maxLength, name } = WELCOME_EMBED_RULES[field];
  if (value.length > maxLength) return `Make sure your ${name} is at most ${maxLength} characters long`;
  if (kind === "text") {
    return value.length < MIN_LENGTH
      ? `Make sure your ${name} is at least ${MIN_LENGTH} characters long`
      : null;
  }
  if (kind === "image" && IMAGE_PLACEHOLDERS.includes(value)) return null;
  return isWebUrl(value) ? null : `Make sure your ${name} is a valid link`;
};

export const buildWelcomeEmbed = (embed: WelcomeEmbed, values: PlaceholderValues): APIEmbed | null => {
  const text = (value: string | null) => (value === null ? "" : fillPlaceholders(value, values));
  const link = (value: string | null) => {
    const resolved = text(value);
    return isWebUrl(resolved) ? resolved : null;
  };
  const title = text(embed.title);
  const description = text(embed.description);
  const author = text(embed.authorName);
  const footer = text(embed.footerText);
  const titleUrl = link(embed.titleUrl);
  const authorIcon = link(embed.authorUrl);
  const footerIcon = link(embed.footerUrl);
  const thumbnail = link(embed.thumbnail);
  const image = link(embed.image);

  if (
    [title, description, author, footer].every((value) => value === "") &&
    thumbnail === null &&
    image === null
  ) {
    return null;
  }
  return {
    color: embedColor(embed.color),
    ...(title === "" ? {} : { title: title.slice(0, 256) }),
    ...(title === "" || titleUrl === null ? {} : { url: titleUrl }),
    ...(description === "" ? {} : { description: description.slice(0, 4096) }),
    ...(author === ""
      ? {}
      : { author: { name: author.slice(0, 256), ...(authorIcon === null ? {} : { icon_url: authorIcon }) } }),
    ...(footer === ""
      ? {}
      : {
          footer: { text: footer.slice(0, 2048), ...(footerIcon === null ? {} : { icon_url: footerIcon }) },
        }),
    ...(thumbnail === null ? {} : { thumbnail: { url: thumbnail } }),
    ...(image === null ? {} : { image: { url: image } }),
    ...(embed.timestamp ? { timestamp: new Date().toISOString() } : {}),
  };
};
