import type { PreviewProfile, VoteChoice, VoteGame } from "@/types/discord-preview";

export const PROFILES = {
  wouldyou: { author: "Would You", avatar: "/Logo.svg", app: true },
  dominik: { author: "Dominik", avatar: "/staff/dominik-koch.webp", color: "#55cbcd" },
  nightkiller: { author: "NightKiller_2", avatar: "/staff/Nightkiller.webp", color: "#00fff5" },
  pod: { author: "Pod", avatar: "/staff/Pod.webp", color: "#ff6aa6" },
  finn: { author: "Finn", avatar: "/staff/Finn.webp", color: "#23ce6b" },
  paulos: { author: "Paulos", avatar: "/staff/Paulos.webp", color: "#ec7c26" },
  invalid: { author: "InvalidKiller", avatar: "/staff/Invalid.webp", color: "#f8dd3f" },
  gersti: { author: "Gersti", avatar: "/staff/Gersti.webp", color: "#ff69eb" },
} as const satisfies Record<string, PreviewProfile>;

export const VOTE_GAMES: Readonly<
  Record<VoteGame, { readonly title: string; readonly choices: readonly [VoteChoice, VoteChoice] }>
> = {
  wouldyourather: {
    title: "Would You Rather",
    choices: [
      { label: "Option 1", emoji: "/emojis/one.svg" },
      { label: "Option 2", emoji: "/emojis/two.svg" },
    ],
  },
  neverhaveiever: {
    title: "Never Have I Ever",
    choices: [
      { label: "Have", emoji: "/emojis/check.svg" },
      { label: "Have not", emoji: "/emojis/cross.svg" },
    ],
  },
};

export const REPLY_PANEL = "px-3 pt-12 pb-3 xs:px-6 sm:pt-24 sm:pb-5";
export const PREVIEW_QUESTIONS = 4;
export const MAX_PREVIEW_LENGTH = 110;
export const DAILY_QUESTION_ID = "554af800-ac0a-43ee-b7e5-3e1cb0acb1ec";
export const HIGHER_LOWER_PREVIEW = {
  keyword: {
    name: "Mcdonalds",
    url: "https://www.flickr.com/photos/jeepersmedia/14148153870/",
  },
  history: {
    name: "Wrestling",
    url: "http://www.istockphoto.com/photo/el-bolte-gm172983250-7236861",
  },
  image: "/higher-lower-round.webp",
  gameId: "32c7b7c4-6e6a",
} as const;
