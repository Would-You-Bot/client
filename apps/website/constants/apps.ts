import type { AppStore, MobileApp } from "@/types/app";

export const APP_DEVELOPER = { name: "Dominik Koch", url: "https://dominikkoch.dev" } as const;

export const APP_DEVELOPER_AVATAR = "/staff/dominik-koch.webp";

export const SCREENSHOT_WIDTH = 780;

export const APP_STORE_NAMES: Readonly<Record<AppStore, string>> = {
  appStore: "App Store",
  googlePlay: "Google Play",
  gameJolt: "Game Jolt",
};

export const MOBILE_APPS: ReadonlyArray<MobileApp> = [
  {
    slug: "truth-or-dare",
    name: "Truth or Dare",
    tagline: "2,000+ Truth or Dare questions for friends, couples and party nights.",
    description: [
      "Truth or Dare should not need a rulebook or someone keeping score. Add players, pick the rounds and categories then pass the phone around. The app handles turns and scoring and works offline.",
      "On each turn, choose Truth, Dare or let the app surprise you. Swipe right when someone finishes the card or left when they skip it. Truths are worth 1 point, dares are worth 2 and the final leaderboard settles the winner.",
    ],
    features: [
      "2,000+ questions and challenges",
      "Games for two or more players",
      "Adjustable round count",
      "Six mixable categories",
      "Offline play with no account",
      "Shareable final results",
      "Dyslexia-friendly font",
      "Colorblind modes",
      "English, German, Spanish and French",
    ],
    note: "Some categories need Pro. Mature categories are for players aged 18 or older.",
    operatingSystem: "iOS, Android",
    downloads: [
      { store: "appStore", href: "https://apps.apple.com/app/truth-or-dare-party/id6788346572" },
      {
        store: "googlePlay",
        href: "https://play.google.com/store/apps/details?id=dev.dominikkoch.truthordare",
      },
      { store: "gameJolt", href: "https://gamejolt.com/games/truth-or-dare/1143894" },
    ],
    screenshots: {
      height: 1695,
      light:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAYAAAAECAIAAAAiZtkUAAAAV0lEQVR42gFMALP/A/TGFoUKP7FRmP5FlO2pV/n0KgNQREga3fUeCgrJAiTfseJWOoYCJ+X5Llk06fEKA/n9XyydtcIdAq00BAUKB8ntKgP5BBUkw6/APTmEIWtRRmxiAAAAAElFTkSuQmCC",
      captions: [
        "The party game on one phone",
        "Tell the truth or do the dare",
        "Over 2,000 cards in 6 categories",
        "Add your friends",
        "Pass it to the next player",
        "Crown the winner",
      ],
    },
  },
  {
    slug: "act-as-if",
    name: "Act as If",
    tagline: "A charades party game with secret prompts, ridiculous acting and wild guesses.",
    description: [
      "Act as If is a charades party game for friends who like to act things out. One phone goes around the room. On your turn you hold the card to read a secret prompt, let go to hide it again and perform it while everyone else guesses.",
      "You might be a pigeon fighting for a french fry, a GPS voice slowly losing patience with the driver, or a T-Rex trying to make a bed. If your friends guess it, swipe right and score. If it flops, swipe left and pass the phone on. After the last round, the player with the most points wins the crown.",
    ],
    features: [
      "Over 100 acts in six packs",
      "Games for two or more players",
      "3, 6, 9 or 12 rounds",
      "Prompts only show while a finger is on the card",
      "Offline play",
      "Shareable top three",
      "Dyslexia-friendly font",
      "Colorblind mode",
      "English, German, Spanish and French",
    ],
    note: "Some categories need Pro. Hard and NSFW are for adults only.",
    operatingSystem: "Android",
    downloads: [
      { store: "googlePlay", href: "https://play.google.com/store/apps/details?id=dev.dominikkoch.actasif" },
      { store: "gameJolt", href: "https://gamejolt.com/games/act-as-if/1143898" },
    ],
    screenshots: {
      height: 1387,
      light:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAYAAAAECAIAAAAiZtkUAAAAV0lEQVR42gFMALP/ATFn7/v67hUDF0z8C0uC82JpjAQJFAAB7xH2IPQPBLdSdzURJ2sC7d/2/yMI5BXqt9Q6AgQG8OHGAggLDAYT/RK+FfwF8QYHBO/ew71VH4QHBEwYAAAAAElFTkSuQmCC",
      captions: [
        "Act it out and let them guess",
        "Read it in secret, then act it out",
        "Over 100 acts in 6 categories",
        "Add your friends",
        "Pass it to the next player",
        "Crown the winner",
      ],
    },
  },
];
