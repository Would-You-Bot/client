import { VOTE_OPTIONS, VOTE_TYPES } from "@would-you/domain";
import { bigint, boolean, check, index, integer, primaryKey, snakeCase, text } from "drizzle-orm/pg-core";
import { isOneOf } from "./checks.ts";
import { instant } from "./columns.ts";

export const votes = snakeCase.table(
  "votes",
  {
    id: text().primaryKey(),
    guildId: text(),
    channelId: text().notNull(),
    type: text({ enum: VOTE_TYPES }).notNull(),
    question: text(),
    createdAt: instant().notNull().defaultNow(),
  },
  (table) => [
    index("votes_created_idx").on(table.createdAt),
    check("votes_type_check", isOneOf(table.type, VOTE_TYPES)),
  ],
);

export const voteEntries = snakeCase.table(
  "vote_entries",
  {
    voteId: text()
      .notNull()
      .references(() => votes.id, { onDelete: "cascade" }),
    userId: text().notNull(),
    option: text({ enum: VOTE_OPTIONS }).notNull(),
    position: bigint({ mode: "number" }).generatedAlwaysAsIdentity(),
  },
  (table) => [
    primaryKey({ columns: [table.voteId, table.userId] }),
    check("vote_entries_option_check", isOneOf(table.option, VOTE_OPTIONS)),
  ],
);

export const memberVoteEntries = snakeCase.table(
  "member_vote_entries",
  {
    voteId: text()
      .notNull()
      .references(() => votes.id, { onDelete: "cascade" }),
    userId: text().notNull(),
    targetId: text().notNull(),
    position: bigint({ mode: "number" }).generatedAlwaysAsIdentity(),
  },
  (table) => [primaryKey({ columns: [table.voteId, table.userId] })],
);

export const higherLowerGames = snakeCase.table("higher_lower_games", {
  id: text().primaryKey(),
  creatorId: text().notNull(),
  guildId: text(),
  score: integer().notNull().default(0),
  currentItemId: text().notNull(),
  previousItemIds: text().array().notNull(),
  finished: boolean().notNull().default(false),
  createdAt: instant().notNull().defaultNow(),
});
