import { Schema } from "effect";
import {
  CommandCooldownType,
  CooldownScope,
  DailyTime,
  Language,
  MessageStyle,
  QuestionMode,
  QuestionType,
  ReplayType,
} from "./primitives.ts";
import { WelcomeEmbed } from "./welcome-embed.ts";

const nullableText = Schema.NullOr(Schema.String);
const nullableDate = Schema.NullOr(Schema.Date);

export const Guild = Schema.Struct({
  guildId: Schema.String,
  language: Language,
  joinedAt: nullableDate,
  lastUsedAt: nullableDate,

  welcomeEnabled: Schema.Boolean,
  welcomeChannelId: nullableText,
  welcomePing: Schema.Boolean,
  welcomeType: QuestionMode,
  welcomeMessage: nullableText,
  welcomeEmbedEnabled: Schema.Boolean,
  welcomeEmbed: WelcomeEmbed,

  dailyEnabled: Schema.Boolean,
  dailyChannelId: nullableText,
  dailyRoleId: nullableText,
  dailyQuestionTypes: Schema.Array(QuestionType),
  dailyTimezone: Schema.String,
  dailyTime: DailyTime,
  dailyThread: Schema.Boolean,
  dailyAutoPin: Schema.Boolean,
  dailyExcludedDays: Schema.Array(Schema.Int),
  dailyError: nullableText,

  replayEnabled: Schema.Boolean,
  replayCooldownMs: Schema.Int,
  replayBy: CooldownScope,
  replayType: ReplayType,
  commandCooldownMs: Schema.Int,
  commandBy: CooldownScope,
  commandType: CommandCooldownType,

  questionMode: QuestionMode,
  messageStyle: MessageStyle,
  wyrSplit: Schema.Boolean,
  settingsRoleId: nullableText,
  twoTruthsEnabled: Schema.Boolean,

  premium: Schema.Boolean,
  premiumPending: Schema.Boolean,
  premiumExpiresAt: nullableDate,
  premiumUserId: nullableText,
  webhookName: nullableText,
  webhookAvatar: nullableText,
});
export type Guild = typeof Guild.Type;
export type GuildPatch = Partial<Omit<Guild, "guildId">>;
