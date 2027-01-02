import type { TranslationKey, Translator } from "@would-you/content";
import { Guilds } from "@would-you/database";
import { MAX_REPLAY_CHANNELS, type QuestionMode, QuestionType } from "@would-you/domain";
import { Effect, Schema } from "effect";
import { promptPanel } from "../../cards/settings/layout.ts";
import { QUESTION_TYPE_CHOICES } from "../../constants/questions.ts";
import type { ComponentContext, ComponentHandler, WithGuild } from "../../types/handler.ts";
import {
  channelSelect,
  overflowMenu,
  type Row,
  roleSelect,
  row,
  stringSelect,
  v2,
} from "../../utils/components.ts";
import { replyNotice, update } from "../../utils/replies.ts";

type Context = WithGuild<ComponentContext>;

const LEGACY_QUESTION_TYPES: Readonly<Record<string, QuestionType>> = {
  wyrModel: "wouldyourather",
  nhieModel: "neverhaveiever",
  wwydModel: "wwyd",
  truthModel: "truth",
  dareModel: "dare",
  topicModel: "topic",
};

const isQuestionType = Schema.is(QuestionType);

export const parseQuestionTypes = (values: ReadonlyArray<string>): ReadonlyArray<QuestionType> =>
  values.map((value) => LEGACY_QUESTION_TYPES[value] ?? value).filter(isQuestionType);

export const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

const MODE_OPTIONS: ReadonlyArray<{ label: string; value: QuestionMode; description: string }> = [
  { label: "Regular", value: "regular", description: "This changes it to use only default messages." },
  { label: "Mixed", value: "mixed", description: "This changes it to use both custom & default messages." },
  { label: "Custom", value: "custom", description: "This changes it to use only custom messages." },
];

export const modeOptions = (selected: QuestionMode) =>
  MODE_OPTIONS.map((option) => ({ ...option, default: option.value === selected }));

const removeRoleRow = (
  t: Translator,
  customId: string,
  label:
    | "Settings.components.roleActions.removeDailyRole"
    | "Settings.components.roleActions.removeCustomPerm",
): Row =>
  row(
    overflowMenu([
      {
        label: t("Settings.components.common.actions"),
        items: [{ label: t(label), customId, danger: true, emoji: "🗑️" }],
      },
    ]),
  );

const prompt = (
  id: string,
  text: TranslationKey,
  rows: (context: Context) => ReadonlyArray<Row>,
): ComponentHandler => ({
  id,
  access: "settings",
  run: (context) => Effect.succeed(update(v2(promptPanel(context.t(text), rows(context))))),
});

const replayChannelPrompt: ComponentHandler = {
  id: "replayChannels",
  access: "settings",
  run: Effect.fn("components.replayChannels")(function* ({ guild, t }) {
    const channels = yield* (yield* Guilds).replayChannels(guild.guildId);
    return channels.length >= MAX_REPLAY_CHANNELS
      ? replyNotice(t("Settings.replayChannelLimit"), "warning")
      : update(
          v2(
            promptPanel(t("Settings.replayChannel"), [
              row(channelSelect("selectMenuReplay", "Select a channel")),
            ]),
          ),
        );
  }),
};

const removeReplayChannelPrompt: ComponentHandler = {
  id: "replayDeleteChannels",
  access: "settings",
  run: Effect.fn("components.replayDeleteChannels")(function* ({ guild, t }) {
    const channels = yield* (yield* Guilds).replayChannels(guild.guildId);
    if (channels.length === 0) return replyNotice(t("Settings.replayChannelNone"), "warning");
    const options = channels
      .slice(0, 25)
      .map(({ channelId, name }) => ({ label: name || channelId, value: channelId }));
    return update(
      v2(
        promptPanel(t("Settings.replayDelete"), [
          row(
            stringSelect("replayDelete", options, {
              placeholder: "Select a channel to remove cooldown from",
            }),
          ),
        ]),
      ),
    );
  }),
};

export const settingsPrompts: ReadonlyArray<ComponentHandler> = [
  prompt("dailyChannel", "Settings.dailyChannel", () => [
    row(channelSelect("selectMenuChannel", "Select a channel")),
  ]),
  prompt("dailyRole", "Settings.dailyRole", ({ guild, t }) => [
    row(roleSelect("selectMenuRole", "Select a role")),
    ...(guild.dailyRoleId === null
      ? []
      : [removeRoleRow(t, "deleteDailyRole", "Settings.components.roleActions.removeDailyRole")]),
  ]),
  prompt("dailyType", "Settings.dailyType", ({ guild }) => [
    row(stringSelect("selectMenuType", modeOptions(guild.questionMode), { placeholder: "Select a type" })),
  ]),
  prompt("dailyQuestionType", "Settings.dailyQuestionType", ({ guild }) => [
    row(
      stringSelect(
        "selectMenuQuestionType",
        QUESTION_TYPE_CHOICES.map(({ name, value }) => ({
          label: name,
          value,
          default: guild.dailyQuestionTypes.includes(value),
        })),
        {
          placeholder: "Enable/Disable Question Types",
          min_values: 1,
          max_values: QUESTION_TYPE_CHOICES.length,
        },
      ),
    ),
  ]),
  prompt("daySelection", "Settings.daysSelection", ({ guild, t }) => [
    row(
      stringSelect(
        "selectMenuDays",
        WEEKDAYS.map((day, index) => ({
          label: t(`Settings.select.${day}`),
          value: String(index),
          default: guild.dailyExcludedDays.includes(index),
        })),
        { placeholder: "Click on any of the days.", min_values: 0, max_values: WEEKDAYS.length - 1 },
      ),
    ),
  ]),
  prompt("customTypes", "Settings.button.setGlobal", ({ guild, t }) => [
    row(
      stringSelect("selectMenuCustomTypes", modeOptions(guild.questionMode), {
        placeholder: t("Settings.button.setGlobal"),
      }),
    ),
  ]),
  prompt("setPerChannel", "Settings.button.setChannel", ({ t }) => [
    row(channelSelect("selectMenuPerChannel", t("Settings.button.setChannel"))),
  ]),
  prompt("customPerm", "Settings.customPerm", ({ guild, t }) => [
    row(roleSelect("selectMenuCustomRole", "Select a role that can add custom messages.")),
    ...(guild.settingsRoleId === null
      ? []
      : [removeRoleRow(t, "deleteCustomPerm", "Settings.components.roleActions.removeCustomPerm")]),
  ]),
  prompt("welcomeChannel", "Settings.dailyChannel", () => [
    row(channelSelect("selectMenuWelcome", "Select a channel")),
  ]),
  prompt("welcomeType", "Settings.welcomeType", ({ guild }) => [
    row(
      stringSelect("selectMenuWelcomeType", modeOptions(guild.welcomeType), { placeholder: "Select a type" }),
    ),
  ]),
  replayChannelPrompt,
  removeReplayChannelPrompt,
];
