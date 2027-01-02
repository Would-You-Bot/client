import { DEFAULT_LANGUAGE, GAMES, LANGUAGES } from "@would-you/domain";
import { sql } from "drizzle-orm";
import { boolean, check, index, integer, primaryKey, snakeCase, text } from "drizzle-orm/pg-core";
import { isOneOf } from "./checks.ts";
import { timestamps } from "./columns.ts";

export const users = snakeCase.table(
  "users",
  {
    userId: text().primaryKey(),
    language: text({ enum: LANGUAGES }).notNull().default(DEFAULT_LANGUAGE),
    votePrivacy: boolean().notNull().default(false),
    higherLowerHighscore: integer().notNull().default(0),
    ...timestamps,
  },
  (table) => [
    index("users_highscore_idx")
      .on(table.higherLowerHighscore.desc())
      .where(sql`${table.higherLowerHighscore} > 0`),
    check("users_language_check", isOneOf(table.language, LANGUAGES)),
  ],
);

export const userGameStats = snakeCase.table(
  "user_game_stats",
  {
    userId: text()
      .notNull()
      .references(() => users.userId, { onDelete: "cascade" }),
    game: text({ enum: GAMES }).notNull(),
    commandUses: integer().notNull().default(0),
    replayUses: integer().notNull().default(0),
    yesVotes: integer().notNull().default(0),
    noVotes: integer().notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.game] }),
    check("user_game_stats_game_check", isOneOf(table.game, GAMES)),
  ],
);
