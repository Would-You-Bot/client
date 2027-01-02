import { LANGUAGES } from "@would-you/domain";
import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, snakeCase, text } from "drizzle-orm/pg-core";
import { isOneOf } from "./checks.ts";
import { instant } from "./columns.ts";

export const twoTruthsRounds = snakeCase.table(
  "two_truths_rounds",
  {
    id: text().primaryKey(),
    authorId: text().notNull(),
    language: text({ enum: LANGUAGES }).notNull(),
    lie: integer().$type<1 | 2 | 3>().notNull(),
    channelId: text(),
    messageId: text(),
    revealsAt: instant().notNull(),
    revealedAt: instant(),
    createdAt: instant().notNull().defaultNow(),
  },
  (table) => [
    index("two_truths_rounds_due_idx").on(table.revealsAt).where(sql`${table.messageId} IS NOT NULL`),
    check("two_truths_rounds_language_check", isOneOf(table.language, LANGUAGES)),
    check("two_truths_rounds_lie_check", sql`${table.lie} BETWEEN 1 AND 3`),
  ],
);

export const twoTruthsGuesses = snakeCase.table(
  "two_truths_guesses",
  {
    roundId: text()
      .notNull()
      .references(() => twoTruthsRounds.id, { onDelete: "cascade" }),
    userId: text().notNull(),
    statement: integer().$type<1 | 2 | 3>().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.roundId, table.userId] }),
    check("two_truths_guesses_statement_check", sql`${table.statement} BETWEEN 1 AND 3`),
  ],
);
