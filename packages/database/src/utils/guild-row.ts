import type { Guild, GuildPatch, WelcomeEmbed } from "@would-you/domain";
import type { guilds } from "../schema/index.ts";

type GuildRow = typeof guilds.$inferSelect;

const welcomeEmbedColumns = (embed: WelcomeEmbed) => ({
  welcomeEmbedTitle: embed.title,
  welcomeEmbedTitleUrl: embed.titleUrl,
  welcomeEmbedDescription: embed.description,
  welcomeEmbedAuthorName: embed.authorName,
  welcomeEmbedAuthorUrl: embed.authorUrl,
  welcomeEmbedThumbnail: embed.thumbnail,
  welcomeEmbedImage: embed.image,
  welcomeEmbedFooterText: embed.footerText,
  welcomeEmbedFooterUrl: embed.footerUrl,
  welcomeEmbedColor: embed.color,
  welcomeEmbedTimestamp: embed.timestamp,
  welcomeEmbedContent: embed.content,
});

export const toGuild = ({
  welcomeEmbedTitle,
  welcomeEmbedTitleUrl,
  welcomeEmbedDescription,
  welcomeEmbedAuthorName,
  welcomeEmbedAuthorUrl,
  welcomeEmbedThumbnail,
  welcomeEmbedImage,
  welcomeEmbedFooterText,
  welcomeEmbedFooterUrl,
  welcomeEmbedColor,
  welcomeEmbedTimestamp,
  welcomeEmbedContent,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  ...settings
}: GuildRow): Guild => ({
  ...settings,
  welcomeEmbed: {
    title: welcomeEmbedTitle,
    titleUrl: welcomeEmbedTitleUrl,
    description: welcomeEmbedDescription,
    authorName: welcomeEmbedAuthorName,
    authorUrl: welcomeEmbedAuthorUrl,
    thumbnail: welcomeEmbedThumbnail,
    image: welcomeEmbedImage,
    footerText: welcomeEmbedFooterText,
    footerUrl: welcomeEmbedFooterUrl,
    color: welcomeEmbedColor,
    timestamp: welcomeEmbedTimestamp,
    content: welcomeEmbedContent,
  },
});

export const fromGuildPatch = ({
  welcomeEmbed,
  dailyQuestionTypes,
  dailyExcludedDays,
  ...settings
}: GuildPatch): Partial<typeof guilds.$inferInsert> => ({
  ...settings,
  ...(dailyQuestionTypes === undefined ? {} : { dailyQuestionTypes: [...dailyQuestionTypes] }),
  ...(dailyExcludedDays === undefined ? {} : { dailyExcludedDays: [...dailyExcludedDays] }),
  ...(welcomeEmbed === undefined ? {} : welcomeEmbedColumns(welcomeEmbed)),
});
