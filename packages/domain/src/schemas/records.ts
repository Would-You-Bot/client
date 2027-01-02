import { Schema } from "effect";
import { Language, QuestionMode, QuestionType, VoteType } from "./primitives.ts";

export const Translations = Schema.Struct({
  de: Schema.optionalKey(Schema.NullOr(Schema.String)),
  es: Schema.optionalKey(Schema.NullOr(Schema.String)),
  fr: Schema.optionalKey(Schema.NullOr(Schema.String)),
  it: Schema.optionalKey(Schema.NullOr(Schema.String)),
});
export type Translations = typeof Translations.Type;

export const Question = Schema.Struct({
  id: Schema.String,
  type: QuestionType,
  question: Schema.String,
  translations: Translations,
});
export type Question = typeof Question.Type;

export const CustomQuestion = Schema.Struct({
  guildId: Schema.String,
  id: Schema.String,
  type: QuestionType,
  question: Schema.String,
});
export type CustomQuestion = typeof CustomQuestion.Type;

export const PendingQuestion = Schema.Struct({
  id: Schema.String,
  guildId: Schema.String,
  type: QuestionType,
  original: Schema.String,
  suggestion: Schema.String,
});
export type PendingQuestion = typeof PendingQuestion.Type;

export const User = Schema.Struct({
  userId: Schema.String,
  language: Language,
  votePrivacy: Schema.Boolean,
  higherLowerHighscore: Schema.Int,
});
export type User = typeof User.Type;

export const Vote = Schema.Struct({
  id: Schema.String,
  guildId: Schema.NullOr(Schema.String),
  channelId: Schema.String,
  type: VoteType,
  question: Schema.NullOr(Schema.String),
});
export type Vote = typeof Vote.Type;

export const VoteCounts = Schema.Struct({ one: Schema.Int, two: Schema.Int });
export type VoteCounts = typeof VoteCounts.Type;

export const Voter = Schema.Struct({ userId: Schema.String, votePrivacy: Schema.Boolean });
export type Voter = typeof Voter.Type;

export const MemberStanding = Schema.Struct({
  targetId: Schema.String,
  votePrivacy: Schema.Boolean,
  votes: Schema.Int,
  rank: Schema.Int,
});
export type MemberStanding = typeof MemberStanding.Type;

export const MemberStandings = Schema.Struct({
  total: Schema.Int,
  leaders: Schema.Array(MemberStanding),
});
export type MemberStandings = typeof MemberStandings.Type;

export const ReplayChannel = Schema.Struct({
  guildId: Schema.String,
  channelId: Schema.String,
  cooldownMs: Schema.Int,
  name: Schema.String,
});
export type ReplayChannel = typeof ReplayChannel.Type;

export const ChannelMode = Schema.Struct({
  guildId: Schema.String,
  channelId: Schema.String,
  questionMode: QuestionMode,
});
export type ChannelMode = typeof ChannelMode.Type;

export const ChannelWebhook = Schema.Struct({
  channelId: Schema.String,
  guildId: Schema.NullOr(Schema.String),
  webhookId: Schema.String,
  webhookToken: Schema.String,
  avatarUrl: Schema.NullOr(Schema.String),
});
export type ChannelWebhook = typeof ChannelWebhook.Type;

export const LeaderboardRow = Schema.Struct({
  userId: Schema.String,
  score: Schema.Int,
  rank: Schema.Int,
  votePrivacy: Schema.Boolean,
});
export type LeaderboardRow = typeof LeaderboardRow.Type;

export const HigherLowerItem = Schema.Struct({
  id: Schema.String,
  keyword: Schema.String,
  value: Schema.Number,
  author: Schema.String,
  link: Schema.String,
  incompleteImage: Schema.optionalKey(Schema.Boolean),
});
export type HigherLowerItem = typeof HigherLowerItem.Type;

export const HigherLowerGame = Schema.Struct({
  id: Schema.String,
  creatorId: Schema.String,
  guildId: Schema.NullOr(Schema.String),
  score: Schema.Int,
  currentItemId: Schema.String,
  previousItemIds: Schema.Array(Schema.String),
  finished: Schema.Boolean,
});
export type HigherLowerGame = typeof HigherLowerGame.Type;

export const DailyRun = Schema.Struct({
  guildId: Schema.String,
  localDate: Schema.String,
  scheduledAt: Schema.Date,
  messageId: Schema.NullOr(Schema.String),
});
export type DailyRun = typeof DailyRun.Type;

export const FeaturedGuild = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  features: Schema.Array(Schema.String),
  memberCount: Schema.Int,
  icon: Schema.NullOr(Schema.String),
  vanityUrlCode: Schema.NullOr(Schema.String),
});
export type FeaturedGuild = typeof FeaturedGuild.Type;

export const ShardReport = Schema.Struct({
  shardId: Schema.Int,
  status: Schema.String,
  ping: Schema.Int,
  guildCount: Schema.Int,
  memberCount: Schema.Int,
  featuredGuilds: Schema.Array(FeaturedGuild),
});
export type ShardReport = typeof ShardReport.Type;
