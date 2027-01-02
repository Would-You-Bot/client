import type { TranslationKey } from "@would-you/content";
import { Guilds } from "@would-you/database";
import { type GuildPatch, MAX_REPLAY_CHANNELS, QuestionMode } from "@would-you/domain";
import { ComponentType } from "discord-api-types/v10";
import { Effect, Schema } from "effect";
import { cooldownModal } from "../../cards/settings/modals.ts";
import { QUESTION_TYPE_CHOICES } from "../../constants/questions.ts";
import { AvatarStorage } from "../../services/avatar-storage.ts";
import type {
  ComponentContext,
  ComponentHandler,
  ModalContext,
  ModalHandler,
  Reply,
  WithGuild,
} from "../../types/handler.ts";
import { modalAttachment, modalList, modalText, modalValue } from "../../utils/interactions.ts";
import { checkbox, checkboxGroup, textInput } from "../../utils/modal-fields.ts";
import { modal, replyNotice } from "../../utils/replies.ts";
import { parseCooldown, resolveTimezone, saveAndShow, showPage } from "../../utils/settings.ts";
import { parseQuestionTypes, WEEKDAYS } from "./prompts.ts";

const MAX_WELCOME_LENGTH = 300;
const MAX_WEBHOOK_NAME_LENGTH = 80;
const DAILY_TIME = /^(?:[01]\d|2[0-3]):[0-5][05]$/;
const BLOCKED_WEBHOOK_NAMES = /discord|everyone|clyde/i;
const isMode = Schema.is(QuestionMode);

const opens = (
  id: string,
  build: (context: WithGuild<ComponentContext>) => Reply,
  premium = false,
): ComponentHandler => ({
  id,
  access: "settings",
  run: (context) =>
    Effect.succeed(
      premium && !context.premium ? replyNotice(context.t("Settings.premium"), "warning") : build(context),
    ),
});

const reject = ({ t }: WithGuild<ModalContext>, key: TranslationKey) =>
  Effect.succeed(replyNotice(t(key), "warning"));

const cooldownHandler = (
  id: string,
  page: "buttons" | "commands",
  same: TranslationKey,
  current: (context: WithGuild<ModalContext>) => number,
  patch: (milliseconds: number) => GuildPatch,
): ModalHandler => ({
  id,
  access: "settings",
  run: (context) => {
    const parsed = parseCooldown(modalText(context.interaction, "input"));
    if ("problem" in parsed) return reject(context, parsed.problem);
    if (parsed.milliseconds === current(context)) return reject(context, same);
    return saveAndShow(context, page, patch(parsed.milliseconds));
  },
});

export const settingsModalButtons: ReadonlyArray<ComponentHandler> = [
  opens("commandCooldown", () =>
    cooldownModal("commandCooldown", "Command Cooldown", "Provide a command cooldown in seconds"),
  ),
  opens("replayCooldown", () =>
    cooldownModal("replayCooldown", "Replay Cooldown", "Provide a replay cooldown in seconds"),
  ),
  opens("dailyInterval", ({ guild }) =>
    modal("dailyInterval", "Daily Post Time", [
      {
        label: "When should it be posted? (HH:MM)",
        component: textInput("input", { placeholder: guild.dailyTime, maxLength: 5 }),
      },
    ]),
  ),
  opens("dailyTimezone", ({ guild }) =>
    modal("dailyTimezone", "Daily Message Timezone", [
      { label: "Provide a timezone", component: textInput("input", { placeholder: guild.dailyTimezone }) },
    ]),
  ),
  opens("welcomeMessage", ({ guild }) =>
    modal("welcomeMessage", "Edit Welcome Message", [
      {
        label: "What should the welcome message be?",
        component: textInput("input", {
          paragraph: true,
          maxLength: MAX_WELCOME_LENGTH,
          placeholder: "Welcome to the server!",
          value: guild.welcomeMessage,
        }),
      },
    ]),
  ),
  opens(
    "webhookName",
    ({ guild }) =>
      modal("webhookNameModal", "Custom Username", [
        {
          label: "Provide a username for QOTD webhooks",
          component: textInput("input", {
            maxLength: MAX_WEBHOOK_NAME_LENGTH,
            placeholder: "This username will be used for QOTD webhooks",
            value: guild.webhookName,
          }),
        },
      ]),
    true,
  ),
  opens(
    "webhookAvatar",
    () =>
      modal("webhookAvatarModal", "Custom Avatar", [
        {
          label: "Upload an avatar",
          description: "PNG, JPG, GIF or WEBP",
          component: { type: ComponentType.FileUpload, custom_id: "input", required: true, max_values: 1 },
        },
      ]),
    true,
  ),
  opens("dailyQuickEdit", ({ guild, premium, t }) =>
    modal("dailyQuickEdit", t("Settings.components.dailyModal.title"), [
      {
        label: t("Settings.components.dailyModal.thread"),
        description: t("Settings.components.dailyModal.threadDesc"),
        component: checkbox("dailyThread", guild.dailyThread),
      },
      {
        label: t("Settings.components.dailyModal.message"),
        description: t("Settings.components.dailyModal.messageDesc"),
        component: checkbox("dailyMsg", guild.dailyEnabled),
      },
      ...(premium
        ? [
            {
              label: t("Settings.components.dailyModal.autoPin"),
              description: t("Settings.components.dailyModal.autoPinDesc"),
              component: checkbox("autoPin", guild.dailyAutoPin),
            },
          ]
        : []),
      {
        label: t("Settings.components.dailyModal.questionTypes"),
        description: t("Settings.components.dailyModal.questionTypesDesc"),
        component: checkboxGroup(
          "dailyQuestionType",
          QUESTION_TYPE_CHOICES.map(({ name, value }) => ({
            label: name,
            value,
            default: guild.dailyQuestionTypes.includes(value),
          })),
          true,
        ),
      },
      {
        label: t("Settings.components.dailyModal.excludedDays"),
        description: t("Settings.components.dailyModal.excludedDaysDesc"),
        component: checkboxGroup(
          "excludedDays",
          WEEKDAYS.map((day, index) => ({
            label: t(`Settings.select.${day}`),
            value: String(index),
            default: guild.dailyExcludedDays.includes(index),
          })),
          false,
        ),
      },
    ]),
  ),
];

export const settingsModals: ReadonlyArray<ModalHandler> = [
  cooldownHandler(
    "commandCooldown",
    "commands",
    "Settings.commandSame",
    ({ guild }) => guild.commandCooldownMs,
    (commandCooldownMs) => ({ commandCooldownMs }),
  ),
  cooldownHandler(
    "replayCooldown",
    "buttons",
    "Settings.replaySame",
    ({ guild }) => guild.replayCooldownMs,
    (replayCooldownMs) => ({ replayCooldownMs }),
  ),
  {
    id: "dailyInterval",
    access: "settings",
    run: (context) => {
      const dailyTime = modalText(context.interaction, "input");
      if (dailyTime === context.guild.dailyTime) return reject(context, "Settings.intervalSame");
      if (!DAILY_TIME.test(dailyTime)) return reject(context, "Settings.intervalInvalid");
      return saveAndShow(context, "daily", { dailyTime });
    },
  },
  {
    id: "dailyTimezone",
    access: "settings",
    run: (context) => {
      const value = modalText(context.interaction, "input");
      if (value.toLowerCase() === context.guild.dailyTimezone.toLowerCase()) {
        return reject(context, "Settings.errorSame");
      }
      const dailyTimezone = resolveTimezone(value);
      return dailyTimezone === null
        ? reject(context, "Settings.errorInvalid")
        : saveAndShow(context, "daily", { dailyTimezone });
    },
  },
  {
    id: "dailyQuickEdit",
    access: "settings",
    run: (context) => {
      const { interaction } = context;
      const dailyEnabled = modalValue(interaction, "dailyMsg") === true;
      return saveAndShow(context, "daily", {
        dailyThread: modalValue(interaction, "dailyThread") === true,
        dailyEnabled,
        ...(context.premium ? { dailyAutoPin: modalValue(interaction, "autoPin") === true } : {}),
        dailyQuestionTypes: parseQuestionTypes(modalList(interaction, "dailyQuestionType")),
        dailyExcludedDays: modalList(interaction, "excludedDays").map(Number),
      });
    },
  },
  {
    id: "welcomeMessage",
    access: "settings",
    run: (context) => {
      const welcomeMessage = modalText(context.interaction, "input");
      return welcomeMessage === "" || welcomeMessage.length > MAX_WELCOME_LENGTH
        ? Effect.succeed(
            replyNotice(
              `The welcome message must be between 1 and ${MAX_WELCOME_LENGTH} characters.`,
              "warning",
            ),
          )
        : saveAndShow(context, "welcome", { welcomeMessage });
    },
  },
  {
    id: "webhookNameModal",
    access: "settings",
    run: (context) => {
      const webhookName = modalText(context.interaction, "input");
      return webhookName === "" || BLOCKED_WEBHOOK_NAMES.test(webhookName)
        ? reject(context, "Settings.filter")
        : saveAndShow(context, "utility", { webhookName });
    },
  },
  {
    id: "webhookAvatarModal",
    access: "settings",
    run: Effect.fn("modals.webhookAvatar")(function* (context) {
      const attachment = modalAttachment(context.interaction, "input");
      if (attachment === null) return yield* reject(context, "Settings.invalidLink");
      const stored = yield* (yield* AvatarStorage).store(context.guild.guildId, attachment).pipe(
        Effect.tapError((error) => Effect.logError("An avatar could not be stored", error)),
        Effect.orElseSucceed(() => "failed" as const),
      );
      if (stored === "unsupported") return yield* reject(context, "Settings.invalidLink");
      return stored === "failed"
        ? replyNotice("An error occurred while uploading the image", "danger")
        : yield* saveAndShow(context, "utility", { webhookAvatar: stored.url });
    }),
  },
  {
    id: "selectMenuReplay_",
    prefix: true,
    access: "settings",
    run: Effect.fn("modals.replayChannel")(function* (context, argument) {
      const parsed = parseCooldown(modalText(context.interaction, "input"));
      if ("problem" in parsed) return yield* reject(context, parsed.problem);
      const guilds = yield* Guilds;
      const { guildId } = context.guild;
      const separator = argument.indexOf("_");
      const channelId = argument.slice(0, separator);
      const existing = yield* guilds.replayChannels(guildId);
      const isNew = !existing.some((channel) => channel.channelId === channelId);
      if (isNew && existing.length >= MAX_REPLAY_CHANNELS) {
        return yield* reject(context, "Settings.replayChannelLimit");
      }
      yield* guilds.setReplayChannels([
        { guildId, channelId, cooldownMs: parsed.milliseconds, name: argument.slice(separator + 1) },
      ]);
      return yield* showPage(context, "buttons");
    }),
  },
  {
    id: "questionTypePerChannel_",
    prefix: true,
    access: "settings",
    run: Effect.fn("modals.channelMode")(function* (context, channelId) {
      const [mode] = modalList(context.interaction, "input");
      if (!isMode(mode)) return yield* reject(context, "Settings.button.typeRegex");
      yield* (yield* Guilds).setChannelModes(context.guild.guildId, [channelId], mode);
      return yield* showPage(context, "questions");
    }),
  },
];
