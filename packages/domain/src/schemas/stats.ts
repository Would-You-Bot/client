import { Schema } from "effect";
import { HIGHER_LOWER_GUESSES, QUESTION_PLACES } from "../constants/stats.ts";
import { Language, QuestionType } from "./primitives.ts";

export const QuestionPlace = Schema.Literals(QUESTION_PLACES);
export type QuestionPlace = typeof QuestionPlace.Type;

export const HigherLowerGuess = Schema.Literals(HIGHER_LOWER_GUESSES);
export type HigherLowerGuess = typeof HigherLowerGuess.Type;

export const HigherLowerAnswer = Schema.Struct({ guess: HigherLowerGuess, correct: Schema.Boolean });
export type HigherLowerAnswer = typeof HigherLowerAnswer.Type;

export const QuestionMessageRecord = Schema.Struct({
  id: Schema.String,
  questionId: Schema.String,
  custom: Schema.Boolean,
  type: QuestionType,
  language: Language,
  place: QuestionPlace,
  guildId: Schema.NullOr(Schema.String),
  channelId: Schema.optionalKey(Schema.String),
  messageId: Schema.optionalKey(Schema.String),
});
export type QuestionMessageRecord = typeof QuestionMessageRecord.Type;

export const ReactionCounts = Schema.Struct({ one: Schema.Int, two: Schema.Int, total: Schema.Int });
export type ReactionCounts = typeof ReactionCounts.Type;
