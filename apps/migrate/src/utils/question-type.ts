import { QUESTION_TYPES, type QuestionType } from "@would-you/domain";
import { LEGACY_QUESTION_TYPES } from "../constants/legacy.ts";

export const questionTypeOf = (value: unknown): QuestionType | null =>
  QUESTION_TYPES.find((type) => type === value) ??
  (typeof value === "string" ? (LEGACY_QUESTION_TYPES[value] ?? null) : null);
