export const QUESTION_TYPES = [
  "wouldyourather",
  "neverhaveiever",
  "truth",
  "dare",
  "wwyd",
  "topic",
  "mostlikelyto",
] as const;

export const GAMES = [...QUESTION_TYPES, "random", "higherlower", "twotruths"] as const;

export const VOTE_TYPES = ["wouldyourather", "neverhaveiever", "mostlikelyto"] as const;

export const DEFAULT_DAILY_QUESTION_TYPES = ["wouldyourather", "wwyd", "neverhaveiever"] as const;
