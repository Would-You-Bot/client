import { QUESTION_TYPES, type Translations } from "@would-you/domain";
import { bigint, boolean, check, index, jsonb, primaryKey, snakeCase, text } from "drizzle-orm/pg-core";
import { isOneOf } from "./checks.ts";
import { instant } from "./columns.ts";
import { guildReference } from "./guilds.ts";

const questionType = () => text({ enum: QUESTION_TYPES }).notNull();

export const questions = snakeCase.table(
  "questions",
  {
    id: text().primaryKey(),
    type: questionType(),
    question: text().notNull(),
    translations: jsonb().$type<Translations>().notNull().default({}),
  },
  (table) => [
    index("questions_type_idx").on(table.type, table.id),
    check("questions_type_check", isOneOf(table.type, QUESTION_TYPES)),
  ],
);

export const guildQuestions = snakeCase.table(
  "guild_questions",
  {
    guildId: guildReference(),
    id: text().notNull(),
    position: bigint({ mode: "number" }).generatedAlwaysAsIdentity(),
    type: questionType(),
    question: text().notNull(),
    createdAt: instant().notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.guildId, table.id] }),
    index("guild_questions_type_idx").on(table.guildId, table.type, table.position),
    check("guild_questions_type_check", isOneOf(table.type, QUESTION_TYPES)),
  ],
);

export const pendingQuestions = snakeCase.table(
  "pending_questions",
  {
    id: text().primaryKey(),
    guildId: guildReference(),
    type: questionType(),
    original: text().notNull(),
    suggestion: text().notNull(),
    expiresAt: instant().notNull(),
  },
  (table) => [check("pending_questions_type_check", isOneOf(table.type, QUESTION_TYPES))],
);

export const usedQuestions = snakeCase.table(
  "used_questions",
  {
    guildId: guildReference(),
    type: questionType(),
    custom: boolean().notNull(),
    questionId: text().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.guildId, table.type, table.custom, table.questionId] }),
    check("used_questions_type_check", isOneOf(table.type, QUESTION_TYPES)),
  ],
);
