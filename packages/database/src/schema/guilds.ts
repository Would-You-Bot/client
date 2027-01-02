import {
  COMMAND_COOLDOWN_TYPES,
  COOLDOWN_SCOPES,
  DEFAULT_DAILY_QUESTION_TYPES,
  DEFAULT_LANGUAGE,
  LANGUAGES,
  MESSAGE_STYLES,
  QUESTION_MODES,
  QUESTION_TYPES,
  REPLAY_TYPES,
} from "@would-you/domain";
import { sql } from "drizzle-orm";
import { boolean, check, index, integer, primaryKey, snakeCase, text } from "drizzle-orm/pg-core";
import { isOneOf, onlyContains } from "./checks.ts";
import { instant, timestamps } from "./columns.ts";

export const guilds = snakeCase.table(
  "guilds",
  {
    guildId: text().primaryKey(),
    language: text({ enum: LANGUAGES }).notNull().default(DEFAULT_LANGUAGE),
    joinedAt: instant(),
    lastUsedAt: instant(),

    welcomeEnabled: boolean().notNull().default(false),
    welcomeChannelId: text(),
    welcomePing: boolean().notNull().default(false),
    welcomeType: text({ enum: QUESTION_MODES }).notNull().default("mixed"),
    welcomeMessage: text(),
    welcomeEmbedEnabled: boolean().notNull().default(false),
    welcomeEmbedTitle: text(),
    welcomeEmbedTitleUrl: text(),
    welcomeEmbedDescription: text(),
    welcomeEmbedAuthorName: text(),
    welcomeEmbedAuthorUrl: text(),
    welcomeEmbedThumbnail: text(),
    welcomeEmbedImage: text(),
    welcomeEmbedFooterText: text(),
    welcomeEmbedFooterUrl: text(),
    welcomeEmbedColor: text(),
    welcomeEmbedTimestamp: boolean().notNull().default(false),
    welcomeEmbedContent: text(),

    dailyEnabled: boolean().notNull().default(false),
    dailyChannelId: text(),
    dailyRoleId: text(),
    dailyQuestionTypes: text({ enum: QUESTION_TYPES })
      .array()
      .notNull()
      .default([...DEFAULT_DAILY_QUESTION_TYPES]),
    dailyTimezone: text().notNull().default("America/Chicago"),
    dailyTime: text().notNull().default("12:00"),
    dailyThread: boolean().notNull().default(false),
    dailyAutoPin: boolean().notNull().default(false),
    dailyExcludedDays: integer().array().notNull().default([]),
    dailyError: text(),

    replayEnabled: boolean().notNull().default(true),
    replayCooldownMs: integer().notNull().default(30_000),
    replayBy: text({ enum: COOLDOWN_SCOPES }).notNull().default("Guild"),
    replayType: text({ enum: REPLAY_TYPES }).notNull().default("Guild"),
    commandCooldownMs: integer().notNull().default(3000),
    commandBy: text({ enum: COOLDOWN_SCOPES }).notNull().default("Guild"),
    commandType: text({ enum: COMMAND_COOLDOWN_TYPES }).notNull().default("Command"),

    questionMode: text({ enum: QUESTION_MODES }).notNull().default("mixed"),
    messageStyle: text({ enum: MESSAGE_STYLES }).notNull().default("embed"),
    wyrSplit: boolean().notNull().default(false),
    settingsRoleId: text(),
    twoTruthsEnabled: boolean().notNull().default(true),

    premium: boolean().notNull().default(false),
    premiumPending: boolean().notNull().default(false),
    premiumExpiresAt: instant(),
    premiumUserId: text(),
    webhookName: text(),
    webhookAvatar: text(),
    ...timestamps,
  },
  (table) => [
    index("guilds_daily_idx").on(table.dailyTimezone, table.dailyTime).where(sql`${table.dailyEnabled}`),
    check("guilds_language_check", isOneOf(table.language, LANGUAGES)),
    check("guilds_welcome_type_check", isOneOf(table.welcomeType, QUESTION_MODES)),
    check("guilds_question_mode_check", isOneOf(table.questionMode, QUESTION_MODES)),
    check("guilds_message_style_check", isOneOf(table.messageStyle, MESSAGE_STYLES)),
    check("guilds_daily_question_types_check", onlyContains(table.dailyQuestionTypes, QUESTION_TYPES)),
    check("guilds_daily_time_check", sql`${table.dailyTime} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`),
    check("guilds_daily_excluded_days_check", sql`${table.dailyExcludedDays} <@ ARRAY[0, 1, 2, 3, 4, 5, 6]`),
    check("guilds_replay_by_check", isOneOf(table.replayBy, COOLDOWN_SCOPES)),
    check("guilds_replay_type_check", isOneOf(table.replayType, REPLAY_TYPES)),
    check("guilds_command_by_check", isOneOf(table.commandBy, COOLDOWN_SCOPES)),
    check("guilds_command_type_check", isOneOf(table.commandType, COMMAND_COOLDOWN_TYPES)),
    check("guilds_cooldowns_check", sql`${table.replayCooldownMs} >= 0 AND ${table.commandCooldownMs} >= 0`),
  ],
);

export const guildReference = () =>
  text()
    .notNull()
    .references(() => guilds.guildId, { onDelete: "cascade" });

export const guildScores = snakeCase.table(
  "guild_scores",
  { guildId: guildReference(), userId: text().notNull(), score: integer().notNull() },
  (table) => [
    primaryKey({ columns: [table.guildId, table.userId] }),
    index("guild_scores_rank_idx").on(table.guildId, table.score.desc()),
  ],
);

export const guildReplayChannels = snakeCase.table(
  "guild_replay_channels",
  {
    guildId: guildReference(),
    channelId: text().notNull(),
    cooldownMs: integer().notNull(),
    name: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.guildId, table.channelId] })],
);

export const guildChannelModes = snakeCase.table(
  "guild_channel_modes",
  {
    guildId: guildReference(),
    channelId: text().notNull(),
    questionMode: text({ enum: QUESTION_MODES }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.guildId, table.channelId] }),
    check("guild_channel_modes_mode_check", isOneOf(table.questionMode, QUESTION_MODES)),
  ],
);

export const channelWebhooks = snakeCase.table(
  "channel_webhooks",
  {
    channelId: text().primaryKey(),
    guildId: text(),
    webhookId: text().notNull(),
    webhookToken: text().notNull(),
    avatarUrl: text(),
    updatedAt: instant().notNull().defaultNow(),
  },
  (table) => [index("channel_webhooks_guild_idx").on(table.guildId)],
);
