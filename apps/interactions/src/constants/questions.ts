import type { QuestionType } from "@would-you/domain";

export type QuestionGameId = QuestionType | "random";

interface QuestionGame {
  readonly label: string;
  readonly replayId: string;
  readonly style: "vote" | "replay" | "truthOrDare";
}

export const QUESTION_GAMES: Readonly<Record<QuestionGameId, QuestionGame>> = {
  wouldyourather: { label: "WYR", replayId: "wouldyourather", style: "vote" },
  neverhaveiever: { label: "NEVERHAVEIEVER", replayId: "neverhaveiever", style: "vote" },
  wwyd: { label: "WWYD", replayId: "wwyd", style: "replay" },
  topic: { label: "TOPIC", replayId: "topic", style: "replay" },
  truth: { label: "TRUTH", replayId: "truth", style: "truthOrDare" },
  dare: { label: "DARE", replayId: "dare", style: "truthOrDare" },
  random: { label: "RANDOM", replayId: "random", style: "truthOrDare" },
};

export const QUESTION_TYPE_CHOICES = [
  { name: "Would You Rather", value: "wouldyourather" },
  { name: "Never Have I Ever", value: "neverhaveiever" },
  { name: "What Would You Do", value: "wwyd" },
  { name: "Truth", value: "truth" },
  { name: "Dare", value: "dare" },
  { name: "Topic", value: "topic" },
] as const satisfies ReadonlyArray<{ name: string; value: QuestionType }>;

export const QUESTION_TITLES = Object.fromEntries(
  QUESTION_TYPE_CHOICES.map(({ name, value }) => [value, name]),
) as Readonly<Record<QuestionType, string>>;

export const CLASSIC_REACTIONS: Readonly<Partial<Record<QuestionType, ReadonlyArray<string>>>> = {
  wouldyourather: ["🅰️", "🇧"],
  neverhaveiever: ["✅", "❌"],
};

export const SPLIT_REACTIONS: ReadonlyArray<string> = ["1️⃣", "2️⃣"];

export const MAX_CUSTOM_QUESTION_LENGTH = 1500;
