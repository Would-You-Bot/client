import type { QuestionType } from "@would-you/domain";

export type QuestionGameId = QuestionType | "random";

interface QuestionGame {
  readonly replayId: string;
  readonly style: "vote" | "memberVote" | "replay" | "truthOrDare";
}

export const QUESTION_GAMES: Readonly<Record<QuestionGameId, QuestionGame>> = {
  wouldyourather: { replayId: "wouldyourather", style: "vote" },
  neverhaveiever: { replayId: "neverhaveiever", style: "vote" },
  wwyd: { replayId: "wwyd", style: "replay" },
  topic: { replayId: "topic", style: "replay" },
  mostlikelyto: { replayId: "mostlikelyto", style: "memberVote" },
  truth: { replayId: "truth", style: "truthOrDare" },
  dare: { replayId: "dare", style: "truthOrDare" },
  random: { replayId: "random", style: "truthOrDare" },
};

export const QUESTION_TYPE_CHOICES = [
  { name: "Would You Rather", value: "wouldyourather" },
  { name: "Never Have I Ever", value: "neverhaveiever" },
  { name: "What Would You Do", value: "wwyd" },
  { name: "Truth", value: "truth" },
  { name: "Dare", value: "dare" },
  { name: "Topic", value: "topic" },
  { name: "Most Likely To", value: "mostlikelyto" },
] as const satisfies ReadonlyArray<{ name: string; value: QuestionType }>;

export const QUESTION_TITLES = Object.fromEntries(
  QUESTION_TYPE_CHOICES.map(({ name, value }) => [value, name]),
) as Readonly<Record<QuestionType, string>>;

export const GAME_TITLES: Readonly<Record<QuestionGameId, string>> = { ...QUESTION_TITLES, random: "Random" };

export const CLASSIC_REACTIONS: Readonly<Partial<Record<QuestionType, ReadonlyArray<string>>>> = {
  wouldyourather: ["🅰️", "🇧"],
  neverhaveiever: ["✅", "❌"],
};

export const SPLIT_REACTIONS: ReadonlyArray<string> = ["1️⃣", "2️⃣"];

export const MAX_CUSTOM_QUESTION_LENGTH = 1500;
