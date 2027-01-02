import type { Game, QuestionType } from "@would-you/domain";

export const LEGACY_QUESTION_TYPES: Readonly<Record<string, QuestionType>> = {
  wyrModel: "wouldyourather",
  nhieModel: "neverhaveiever",
  truthModel: "truth",
  dareModel: "dare",
  wwydModel: "wwyd",
  topicModel: "topic",
  useful: "wouldyourather",
  useless: "wouldyourather",
};

export const USED_QUESTION_FIELDS: ReadonlyArray<
  readonly [field: string, type: QuestionType, custom: boolean]
> = [
  ["wyrQuestions", "wouldyourather", false],
  ["customWyrQuestions", "wouldyourather", true],
  ["nhieQuestions", "neverhaveiever", false],
  ["customNhieQuestions", "neverhaveiever", true],
  ["truthQuestions", "truth", false],
  ["customTruthQuestions", "truth", true],
  ["dareQuestions", "dare", false],
  ["customDareQuestions", "dare", true],
  ["wwydQuestions", "wwyd", false],
  ["customWwydQuestions", "wwyd", true],
  ["topicQuestions", "topic", false],
  ["customTopicQuestions", "topic", true],
];

export const USER_STAT_FIELDS: ReadonlyArray<readonly [field: string, game: Game]> = [
  ["wouldyourather", "wouldyourather"],
  ["neverhaveiever", "neverhaveiever"],
  ["higherlower", "higherlower"],
  ["whatwouldyoudo", "wwyd"],
  ["truth", "truth"],
  ["dare", "dare"],
  ["random", "random"],
  ["topic", "topic"],
];

export const DEFAULTED_GUILD_FIELDS = [
  "language",
  "welcome",
  "welcomePing",
  "welcomeType",
  "welcomeEmbed",
  "welcomeEmbedTimestamp",
  "dailyMsg",
  "dailyQuestionType",
  "dailyTimezone",
  "dailyInterval",
  "dailyThread",
  "autoPin",
  "excludedDays",
  "replay",
  "replayCooldown",
  "replayBy",
  "replayType",
  "commandCooldown",
  "commandBy",
  "commandType",
  "customTypes",
  "classicMode",
  "wyrSplit",
  "premium",
  "pending",
  "botJoined",
  "lastUsageTimestamp",
] as const;
