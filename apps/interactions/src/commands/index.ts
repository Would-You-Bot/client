import type { Command } from "../types/handler.ts";
import { customCommand } from "./custom.ts";
import { higherLowerCommand } from "./higher-lower.ts";
import { languageCommand } from "./language.ts";
import { leaderboardCommand } from "./leaderboard.ts";
import { privacyCommand } from "./privacy.ts";
import { questionModeCommand } from "./question-mode.ts";
import { questionCommands } from "./questions.ts";
import { settingsCommand } from "./settings.ts";
import { twoTruthsCommand } from "./two-truths.ts";
import { utilityCommands } from "./utility.ts";

export const commands: ReadonlyArray<Command> = [
  ...questionCommands,
  higherLowerCommand,
  twoTruthsCommand,
  leaderboardCommand,
  customCommand,
  languageCommand,
  privacyCommand,
  questionModeCommand,
  settingsCommand,
  ...utilityCommands,
];
