import * as schema from "@would-you/database/schema";

export const TABLES = {
  questions: { table: schema.questions, key: [schema.questions.id] },
  guilds: { table: schema.guilds, key: [schema.guilds.guildId] },
  guildQuestions: {
    table: schema.guildQuestions,
    key: [schema.guildQuestions.guildId, schema.guildQuestions.id],
  },
  guildScores: { table: schema.guildScores, key: [schema.guildScores.guildId, schema.guildScores.userId] },
  guildReplayChannels: {
    table: schema.guildReplayChannels,
    key: [schema.guildReplayChannels.guildId, schema.guildReplayChannels.channelId],
  },
  guildChannelModes: {
    table: schema.guildChannelModes,
    key: [schema.guildChannelModes.guildId, schema.guildChannelModes.channelId],
  },
  usedQuestions: {
    table: schema.usedQuestions,
    key: [
      schema.usedQuestions.guildId,
      schema.usedQuestions.type,
      schema.usedQuestions.custom,
      schema.usedQuestions.questionId,
    ],
  },
  users: { table: schema.users, key: [schema.users.userId] },
  userGameStats: {
    table: schema.userGameStats,
    key: [schema.userGameStats.userId, schema.userGameStats.game],
  },
  votes: { table: schema.votes, key: [schema.votes.id] },
  voteEntries: { table: schema.voteEntries, key: [schema.voteEntries.voteId, schema.voteEntries.userId] },
  higherLowerGames: { table: schema.higherLowerGames, key: [schema.higherLowerGames.id] },
  channelWebhooks: { table: schema.channelWebhooks, key: [schema.channelWebhooks.channelId] },
} as const;

export const GUILD_CHILD_TABLES = [
  schema.guildQuestions,
  schema.guildScores,
  schema.guildReplayChannels,
  schema.guildChannelModes,
] as const;

export const MAX_QUERY_PARAMETERS = 60_000;
