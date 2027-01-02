import type { Guild, GuildPatch } from "@would-you/domain";
import { Effect } from "effect";
import type { ComponentHandler } from "../../types/handler.ts";
import { SETTINGS_PAGES, type SettingsPage } from "../../types/settings.ts";
import { deferUpdate, replyNotice } from "../../utils/replies.ts";
import { saveAndShow, showPage } from "../../utils/settings.ts";

interface Toggle {
  readonly page: SettingsPage;
  readonly premium?: boolean;
  readonly patch: (guild: Guild) => GuildPatch;
}

const TOGGLES: Readonly<Record<string, Toggle>> = {
  dailyMsg: {
    page: "daily",
    patch: ({ dailyEnabled }) => ({ dailyEnabled: !dailyEnabled, dailyError: null }),
  },
  dailyThread: { page: "daily", patch: ({ dailyThread }) => ({ dailyThread: !dailyThread }) },
  autoPin: {
    page: "daily",
    premium: true,
    patch: ({ dailyAutoPin }) => ({ dailyAutoPin: !dailyAutoPin }),
  },
  deleteDailyRole: { page: "daily", patch: () => ({ dailyRoleId: null }) },
  commandBy: {
    page: "commands",
    patch: ({ commandBy }) => ({ commandBy: commandBy === "Guild" ? "User" : "Guild" }),
  },
  commandType: {
    page: "commands",
    patch: ({ commandType }) => ({ commandType: commandType === "Command" ? "Guild" : "Command" }),
  },
  replayBy: {
    page: "buttons",
    patch: ({ replayBy }) => ({ replayBy: replayBy === "Guild" ? "User" : "Guild" }),
  },
  replayType: {
    page: "buttons",
    patch: ({ replayType }) => ({ replayType: replayType === "Channels" ? "Guild" : "Channels" }),
  },
  wyrSplit: { page: "questions", patch: ({ wyrSplit }) => ({ wyrSplit: !wyrSplit }) },
  classicMode: {
    page: "utility",
    patch: ({ messageStyle }) => ({ messageStyle: messageStyle === "classic" ? "embed" : "classic" }),
  },
  twoTruths: {
    page: "utility",
    patch: ({ twoTruthsEnabled }) => ({ twoTruthsEnabled: !twoTruthsEnabled }),
  },
  deleteCustomPerm: { page: "utility", patch: () => ({ settingsRoleId: null }) },
  welcome: { page: "welcome", patch: ({ welcomeEnabled }) => ({ welcomeEnabled: !welcomeEnabled }) },
  welcomePing: { page: "welcome", patch: ({ welcomePing }) => ({ welcomePing: !welcomePing }) },
};

const toggleButtons = Object.entries(TOGGLES).map(
  ([id, { page, patch, premium = false }]): ComponentHandler => ({
    id,
    access: "settings",
    run: (context) =>
      premium && !context.premium
        ? Effect.succeed(replyNotice(context.t("Settings.premium"), "warning"))
        : saveAndShow(context, page, patch(context.guild)),
  }),
);

const pageButton = (id: string, page: SettingsPage): ComponentHandler => ({
  id,
  access: "settings",
  run: (context) => showPage(context, page),
});

const menu: ComponentHandler = {
  id: "settingsMenu_",
  prefix: true,
  access: "settings",
  run: (context, name) => {
    const page = SETTINGS_PAGES.find((candidate) => candidate === name);
    return page === undefined ? Effect.succeed(deferUpdate()) : showPage(context, page);
  },
};

export const settingsToggles: ReadonlyArray<ComponentHandler> = [
  ...toggleButtons,
  menu,
  pageButton("cooldownButtons", "buttons"),
  pageButton("cooldownCommands", "commands"),
  pageButton("welcomeEmbed", "welcome"),
];
