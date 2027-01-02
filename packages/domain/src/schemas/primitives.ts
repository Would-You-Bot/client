import { Schema } from "effect";
import { GAMES, QUESTION_TYPES, VOTE_TYPES } from "../constants/games.ts";
import { LANGUAGES } from "../constants/languages.ts";
import {
  COMMAND_COOLDOWN_TYPES,
  COOLDOWN_SCOPES,
  MESSAGE_STYLES,
  QUESTION_MODES,
  REPLAY_TYPES,
  VOTE_OPTIONS,
} from "../constants/settings.ts";

export const Snowflake = Schema.String.check(Schema.isPattern(/^\d{17,20}$/));

export const Language = Schema.Literals(LANGUAGES);
export type Language = typeof Language.Type;

export const QuestionType = Schema.Literals(QUESTION_TYPES);
export type QuestionType = typeof QuestionType.Type;

export const Game = Schema.Literals(GAMES);
export type Game = typeof Game.Type;

export const VoteType = Schema.Literals(VOTE_TYPES);
export type VoteType = typeof VoteType.Type;

export const VoteOption = Schema.Literals(VOTE_OPTIONS);
export type VoteOption = typeof VoteOption.Type;

export const QuestionMode = Schema.Literals(QUESTION_MODES);
export type QuestionMode = typeof QuestionMode.Type;

export const MessageStyle = Schema.Literals(MESSAGE_STYLES);
export type MessageStyle = typeof MessageStyle.Type;

export const CooldownScope = Schema.Literals(COOLDOWN_SCOPES);
export type CooldownScope = typeof CooldownScope.Type;

export const CommandCooldownType = Schema.Literals(COMMAND_COOLDOWN_TYPES);
export type CommandCooldownType = typeof CommandCooldownType.Type;

export const ReplayType = Schema.Literals(REPLAY_TYPES);
export type ReplayType = typeof ReplayType.Type;

export const DailyTime = Schema.String.check(Schema.isPattern(/^([01]\d|2[0-3]):[0-5]\d$/));
