import { HIGHER_LOWER_GUESSES, LANGUAGES, QUESTION_PLACES, QUESTION_TYPES } from "@would-you/domain";
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  primaryKey,
  snakeCase,
  text,
} from "drizzle-orm/pg-core";
import { isOneOf } from "./checks.ts";
import { instant } from "./columns.ts";
import { higherLowerGames, voteEntries } from "./games.ts";
import { questions } from "./questions.ts";

export const questionMessages = snakeCase.table(
  "question_messages",
  {
    id: text().primaryKey(),
    questionId: text().notNull(),
    custom: boolean().notNull(),
    imported: boolean().notNull().default(false),
    type: text({ enum: QUESTION_TYPES }).notNull(),
    language: text({ enum: LANGUAGES }).notNull(),
    place: text({ enum: QUESTION_PLACES }).notNull(),
    guildId: text(),
    channelId: text(),
    messageId: text(),
    reactionsOne: integer().notNull().default(0),
    reactionsTwo: integer().notNull().default(0),
    reactionsTotal: integer().notNull().default(0),
    reactionsCheckedAt: instant(),
    sentAt: instant().notNull().defaultNow(),
  },
  (table) => [
    index("question_messages_question_idx").on(table.questionId, table.sentAt),
    index("question_messages_unchecked_idx")
      .on(table.sentAt)
      .where(sql`${table.messageId} IS NOT NULL AND ${table.reactionsCheckedAt} IS NULL`),
    check("question_messages_type_check", isOneOf(table.type, QUESTION_TYPES)),
    check("question_messages_language_check", isOneOf(table.language, LANGUAGES)),
    check("question_messages_place_check", isOneOf(table.place, QUESTION_PLACES)),
  ],
);

export const questionImports = snakeCase.table("question_imports", {
  channelId: text().primaryKey(),
  status: integer().notNull(),
  found: integer().notNull(),
  missing: integer().notNull(),
  checkedAt: instant().notNull().defaultNow(),
});

export const higherLowerRounds = snakeCase.table(
  "higher_lower_rounds",
  {
    gameId: text()
      .notNull()
      .references(() => higherLowerGames.id, { onDelete: "cascade" }),
    round: integer().notNull(),
    previousItemId: text().notNull(),
    currentItemId: text().notNull(),
    guess: text({ enum: HIGHER_LOWER_GUESSES }),
    correct: boolean(),
    shownAt: instant().notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.gameId, table.round] }),
    index("higher_lower_rounds_item_idx").on(table.currentItemId),
    check("higher_lower_rounds_guess_check", isOneOf(table.guess, HIGHER_LOWER_GUESSES)),
  ],
);

export const questionStats = snakeCase
  .view("question_stats", {
    questionId: text().notNull(),
    type: text({ enum: QUESTION_TYPES }).notNull(),
    question: text().notNull(),
    sent: integer().notNull(),
    sentLast30Days: integer("sent_last_30_days").notNull(),
    servers: integer().notNull(),
    votesOne: integer().notNull(),
    votesTwo: integer().notNull(),
    reactionsOne: integer().notNull(),
    reactionsTwo: integer().notNull(),
    reactionsTotal: integer().notNull(),
  })
  .as(sql`
    WITH latest_votes AS (
      SELECT DISTINCT ON (message.question_id, entry.user_id) message.question_id, entry.option
      FROM ${voteEntries} AS entry
      JOIN ${questionMessages} AS message ON message.id = entry.vote_id AND NOT message.custom
      ORDER BY message.question_id, entry.user_id, message.sent_at DESC
    ), ballots AS (
      SELECT question_id,
        count(*) FILTER (WHERE option = 'one') AS one,
        count(*) FILTER (WHERE option = 'two') AS two
      FROM latest_votes
      GROUP BY question_id
    )
    SELECT question.id AS question_id, question.type, question.question,
      (count(*) FILTER (WHERE NOT message.imported))::int AS sent,
      (count(*) FILTER (WHERE NOT message.imported AND message.sent_at > now() - interval '30 days'))::int AS sent_last_30_days,
      count(DISTINCT message.guild_id)::int AS servers,
      coalesce(max(ballots.one), 0)::int AS votes_one,
      coalesce(max(ballots.two), 0)::int AS votes_two,
      sum(message.reactions_one)::int AS reactions_one,
      sum(message.reactions_two)::int AS reactions_two,
      sum(message.reactions_total)::int AS reactions_total
    FROM ${questions} AS question
    JOIN ${questionMessages} AS message ON message.question_id = question.id AND NOT message.custom
    LEFT JOIN ballots ON ballots.question_id = question.id
    GROUP BY question.id`);

export const higherLowerStats = snakeCase
  .view("higher_lower_stats", {
    itemId: text().notNull(),
    shown: integer().notNull(),
    answered: integer().notNull(),
    guessedHigher: integer().notNull(),
    guessedLower: integer().notNull(),
    correct: integer().notNull(),
    correctRate: doublePrecision(),
  })
  .as(sql`
    SELECT current_item_id AS item_id,
      count(*)::int AS shown,
      count(guess)::int AS answered,
      (count(*) FILTER (WHERE guess = 'higher'))::int AS guessed_higher,
      (count(*) FILTER (WHERE guess = 'lower'))::int AS guessed_lower,
      (count(*) FILTER (WHERE correct))::int AS correct,
      avg(correct::int)::double precision AS correct_rate
    FROM ${higherLowerRounds}
    GROUP BY current_item_id`);
