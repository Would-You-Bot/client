import type { ComponentHandler, ModalHandler } from "../types/handler.ts";
import { customQuestionComponents } from "./custom-questions.ts";
import { guidePages } from "./guide.ts";
import { helpButtons } from "./help.ts";
import { higherLowerComponents } from "./higher-lower.ts";
import { leaderboardButton } from "./leaderboard.ts";
import { privacyButton } from "./privacy.ts";
import { questionButtons } from "./questions.ts";
import { settingsModalButtons, settingsModals } from "./settings/modals.ts";
import { settingsPrompts } from "./settings/prompts.ts";
import { settingsSelects } from "./settings/selects.ts";
import { settingsToggles } from "./settings/toggles.ts";
import { welcomeEmbedComponents, welcomeEmbedModals } from "./settings/welcome-embed.ts";
import { twoTruthsComponents, twoTruthsModals } from "./two-truths.ts";
import { votingComponents } from "./voting.ts";

export const components: ReadonlyArray<ComponentHandler> = [
  ...questionButtons,
  ...votingComponents,
  ...higherLowerComponents,
  ...twoTruthsComponents,
  leaderboardButton,
  ...customQuestionComponents,
  ...guidePages,
  ...helpButtons,
  privacyButton,
  ...settingsToggles,
  ...settingsPrompts,
  ...settingsSelects,
  ...settingsModalButtons,
  ...welcomeEmbedComponents,
];

export const modals: ReadonlyArray<ModalHandler> = [
  ...settingsModals,
  ...twoTruthsModals,
  ...welcomeEmbedModals,
];
