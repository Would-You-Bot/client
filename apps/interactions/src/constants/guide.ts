export const GUIDE_PAGES = ["start", "games", "welcome", "daily", "tips"] as const;
export type GuidePage = (typeof GUIDE_PAGES)[number];

export const GUIDE_SECTIONS = [1, 2, 3] as const;

export const GUIDE_EMOJIS: Readonly<Record<GuidePage, string>> = {
  start: "🚀",
  games: "🎲",
  welcome: "👋",
  daily: "🗓️",
  tips: "💡",
};

export const GUIDE_COMMANDS = [
  "custom",
  "dare",
  "higherlower",
  "language",
  "leaderboard",
  "mostlikelyto",
  "neverhaveiever",
  "placeholders",
  "random",
  "settings",
  "topic",
  "truth",
  "twotruths",
  "whatwouldyoudo",
  "wouldyourather",
] as const;
