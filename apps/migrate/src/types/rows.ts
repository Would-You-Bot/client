import type * as schema from "@would-you/database/schema";

export interface Rows {
  readonly questions: typeof schema.questions.$inferInsert;
  readonly guilds: typeof schema.guilds.$inferInsert;
  readonly guildQuestions: typeof schema.guildQuestions.$inferInsert;
  readonly guildScores: typeof schema.guildScores.$inferInsert;
  readonly guildReplayChannels: typeof schema.guildReplayChannels.$inferInsert;
  readonly guildChannelModes: typeof schema.guildChannelModes.$inferInsert;
  readonly usedQuestions: typeof schema.usedQuestions.$inferInsert;
  readonly users: typeof schema.users.$inferInsert;
  readonly userGameStats: typeof schema.userGameStats.$inferInsert;
  readonly votes: typeof schema.votes.$inferInsert;
  readonly voteEntries: typeof schema.voteEntries.$inferInsert;
  readonly higherLowerGames: typeof schema.higherLowerGames.$inferInsert;
  readonly channelWebhooks: typeof schema.channelWebhooks.$inferInsert;
}

export type TableName = keyof Rows;

export type RowsByTable = { readonly [Table in TableName]?: ReadonlyArray<Rows[Table]> };

export interface Note {
  readonly kind: "skipped" | "repaired" | "filled";
  readonly table: TableName;
  readonly reason: string;
}

export interface Transformed {
  readonly rows: RowsByTable;
  readonly notes: ReadonlyArray<Note>;
}
