import { Guilds } from "@would-you/database";
import { type GuildPatch, MessageStyle, QuestionMode } from "@would-you/domain";
import { ComponentType } from "discord-api-types/v10";
import { Effect, Schema } from "effect";
import { cooldownModal } from "../../cards/settings/modals.ts";
import type { ComponentHandler } from "../../types/handler.ts";
import type { SettingsPage } from "../../types/settings.ts";
import { selectedValues } from "../../utils/interactions.ts";
import { deferUpdate, modal } from "../../utils/replies.ts";
import { saveAndShow, showPage } from "../../utils/settings.ts";
import { modeOptions, parseQuestionTypes } from "./prompts.ts";

const isMode = Schema.is(QuestionMode);
const isMessageStyle = Schema.is(MessageStyle);

const select = (
  id: string,
  page: SettingsPage,
  patch: (values: ReadonlyArray<string>) => GuildPatch | null,
): ComponentHandler => ({
  id,
  access: "settings",
  run: (context) => {
    const change = patch(selectedValues(context.interaction));
    return change === null ? Effect.succeed(deferUpdate()) : saveAndShow(context, page, change);
  },
});

const first =
  (patch: (value: string) => GuildPatch | null) =>
  ([value]: ReadonlyArray<string>) =>
    value === undefined ? null : patch(value);

const removeReplayChannel: ComponentHandler = {
  id: "replayDelete",
  access: "settings",
  run: Effect.fn("components.replayDelete")(function* (context) {
    yield* (yield* Guilds).removeReplayChannels(context.guild.guildId, selectedValues(context.interaction));
    return yield* showPage(context, "buttons");
  }),
};

const selectedChannel = ({ interaction }: Parameters<ComponentHandler["run"]>[0]) => {
  const [channelId] = selectedValues(interaction);
  if (channelId === undefined || interaction.data.component_type !== ComponentType.ChannelSelect) return null;
  return { channelId, name: interaction.data.resolved.channels[channelId]?.name ?? "" };
};

const addReplayChannel: ComponentHandler = {
  id: "selectMenuReplay",
  access: "settings",
  run: (context) => {
    const channel = selectedChannel(context);
    return Effect.succeed(
      channel === null
        ? deferUpdate()
        : cooldownModal(
            `selectMenuReplay_${channel.channelId}_${channel.name.slice(0, 25)}`,
            "Replay Cooldown",
            "Provide a replay cooldown in seconds",
          ),
    );
  },
};

const channelModeSelect: ComponentHandler = {
  id: "selectMenuPerChannel",
  access: "settings",
  run: (context) => {
    const channel = selectedChannel(context);
    return Effect.succeed(
      channel === null
        ? deferUpdate()
        : modal(`questionTypePerChannel_${channel.channelId}`, `#${channel.name}`, [
            {
              label: context.t("Settings.components.questions.perChannel"),
              description: context.t("Settings.components.questions.perChannelDesc"),
              component: {
                type: ComponentType.StringSelect,
                custom_id: "input",
                options: modeOptions(context.guild.questionMode),
              },
            },
          ]),
    );
  },
};

export const settingsSelects: ReadonlyArray<ComponentHandler> = [
  select(
    "selectMenuChannel",
    "daily",
    first((dailyChannelId) => ({ dailyChannelId })),
  ),
  select(
    "selectMenuRole",
    "daily",
    first((dailyRoleId) => ({ dailyRoleId })),
  ),
  select(
    "selectMenuType",
    "daily",
    first((value) => (isMode(value) ? { questionMode: value } : null)),
  ),
  select("selectMenuQuestionType", "daily", (values) => {
    const dailyQuestionTypes = parseQuestionTypes(values);
    return dailyQuestionTypes.length === 0 ? null : { dailyQuestionTypes };
  }),
  select("selectMenuDays", "daily", (values) => ({ dailyExcludedDays: values.map(Number) })),
  select(
    "selectMenuCustomTypes",
    "questions",
    first((value) => (isMode(value) ? { questionMode: value } : null)),
  ),
  select(
    "selectMenuCustomRole",
    "utility",
    first((settingsRoleId) => ({ settingsRoleId })),
  ),
  select(
    "selectMenuMessageStyle",
    "utility",
    first((value) => (isMessageStyle(value) ? { messageStyle: value } : null)),
  ),
  select(
    "selectMenuWelcome",
    "welcome",
    first((welcomeChannelId) => ({ welcomeChannelId })),
  ),
  select(
    "selectMenuWelcomeType",
    "welcome",
    first((value) => (isMode(value) ? { welcomeType: value } : null)),
  ),
  removeReplayChannel,
  addReplayChannel,
  channelModeSelect,
];
