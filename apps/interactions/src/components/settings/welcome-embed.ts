import { Guilds } from "@would-you/database";
import type { Guild, WelcomeEmbed } from "@would-you/domain";
import { Effect, Predicate } from "effect";
import { placeholdersPanel } from "../../cards/placeholders.ts";
import { welcomeEmbedEditor } from "../../cards/settings/welcome-embed.ts";
import { EMOJIS } from "../../constants/emojis.ts";
import {
  CLEARABLE_FIELDS,
  WELCOME_BUTTON_FIELDS,
  WELCOME_EMBED_BUTTONS,
  WELCOME_EMBED_RULES,
  type WelcomeEmbedField,
} from "../../constants/welcome.ts";
import { Welcomes } from "../../services/welcomes.ts";
import type { ComponentHandler, ModalHandler } from "../../types/handler.ts";
import { button, row, v2 } from "../../utils/components.ts";
import { modalList, modalText, modalValue } from "../../utils/interactions.ts";
import { checkbox, checkboxGroup, colorPicker, textInput } from "../../utils/modal-fields.ts";
import { deferUpdate, modal, replyNotice, update } from "../../utils/replies.ts";
import type { SettingsContext } from "../../utils/settings.ts";
import { embedColor, welcomeFieldProblem } from "../../utils/welcome-embed.ts";

const IMAGE_EXAMPLE = "https://i.imgur.com/zw4yhxv.jpeg";

const saveEmbed = Effect.fn("welcomeEmbed.save")(function* (
  { guild, t }: SettingsContext,
  change: Partial<WelcomeEmbed>,
  enabled = guild.welcomeEmbedEnabled,
) {
  const updated = yield* (yield* Guilds).update(guild.guildId, {
    welcomeEmbed: { ...guild.welcomeEmbed, ...change },
    welcomeEmbedEnabled: enabled,
  });
  return update(welcomeEmbedEditor(t, updated));
});

const hexColor = (value: unknown, guild: Guild): string | null =>
  Predicate.isNumber(value) ? `#${value.toString(16).padStart(6, "0")}` : guild.welcomeEmbed.color;

const fieldInput = (guild: Guild, field: WelcomeEmbedField, required: boolean) =>
  textInput(field, {
    required,
    paragraph: field === "description" || field === "content",
    maxLength: WELCOME_EMBED_RULES[field].maxLength,
    placeholder: WELCOME_EMBED_RULES[field].kind === "text" ? "Welcome to the server!" : IMAGE_EXAMPLE,
    value: guild.welcomeEmbed[field],
  });

const fieldButtons = WELCOME_EMBED_BUTTONS.map((name): ComponentHandler => {
  const [field, optional] = WELCOME_BUTTON_FIELDS[name];
  return {
    id: `welcomeEmbed${name}`,
    access: "settings",
    run: ({ guild, t }) =>
      Effect.succeed(
        modal(`welcomeEmbedEdit_${name}`, t(`Settings.button.welcomeEmbed${name}`), [
          { label: t(`Settings.button.welcomeEmbed${name}`), component: fieldInput(guild, field, true) },
          ...(optional === undefined
            ? []
            : [
                {
                  label: `What should the ${WELCOME_EMBED_RULES[optional].name} be?`,
                  component: fieldInput(guild, optional, false),
                },
              ]),
        ]),
      ),
  };
});

const colorField = (guild: Guild, t: SettingsContext["t"]) => ({
  label: t("Settings.components.welcomeEmbed.colorLabel"),
  description: t("Settings.components.welcomeEmbed.colorDesc"),
  component: colorPicker("color", embedColor(guild.welcomeEmbed.color)),
});

export const welcomeEmbedComponents: ReadonlyArray<ComponentHandler> = [
  ...fieldButtons,
  {
    id: "welcomeEmbedEdit",
    access: "settings",
    run: ({ guild, t }) => Effect.succeed(update(welcomeEmbedEditor(t, guild))),
  },
  {
    id: "welcomeEmbedColor",
    access: "settings",
    run: ({ guild, t }) =>
      Effect.succeed(
        modal("welcomeEmbedColor", t("Settings.components.welcomeEmbed.colorTitle"), [colorField(guild, t)]),
      ),
  },
  {
    id: "welcomeEmbedTimestamp",
    access: "settings",
    run: (context) => saveEmbed(context, { timestamp: !context.guild.welcomeEmbed.timestamp }),
  },
  {
    id: "welcomeEmbedToggle",
    access: "settings",
    run: (context) => saveEmbed(context, {}, !context.guild.welcomeEmbedEnabled),
  },
  {
    id: "welcomeEmbedDelete_",
    prefix: true,
    access: "settings",
    run: (context, name) => {
      const target = CLEARABLE_FIELDS.find(({ id }) => id === name);
      return target === undefined
        ? Effect.succeed(deferUpdate())
        : saveEmbed(context, { [target.field]: null });
    },
  },
  {
    id: "welcomeEmbedQuickEdit",
    access: "settings",
    run: ({ guild, t }) =>
      Effect.succeed(
        modal("welcomeEmbedQuickEdit", t("Settings.components.welcomeEmbed.quickEditTitle"), [
          colorField(guild, t),
          {
            label: t("Settings.components.welcomeEmbed.timestamp"),
            description: t("Settings.components.welcomeEmbed.timestampDesc"),
            component: checkbox("timestamp", guild.welcomeEmbed.timestamp),
          },
          {
            label: t("Settings.components.welcomeEmbed.enable"),
            description: t("Settings.components.welcomeEmbed.enableDesc"),
            component: checkbox("enabled", guild.welcomeEmbedEnabled),
          },
          {
            label: t("Settings.components.welcomeEmbed.clearFields"),
            description: t("Settings.components.welcomeEmbed.clearFieldsDesc"),
            component: checkboxGroup(
              "clear",
              CLEARABLE_FIELDS.filter(({ id }) => id !== "color").map(({ id, label, suffix }) => ({
                label: `${t(label)}${suffix}`,
                value: id,
              })),
              false,
            ),
          },
        ]),
      ),
  },
  {
    id: "welcomePlaceholders",
    access: "settings",
    run: Effect.fn("components.welcomePlaceholders")(function* ({ guild, t, user }) {
      const server = yield* (yield* Welcomes).server(guild.guildId);
      return update(
        v2(
          placeholdersPanel(t, user, server, [
            row(button("welcomeEmbed", t("Settings.button.welcomeEmbed"), undefined, { emoji: EMOJIS.back })),
          ]),
        ),
      );
    }),
  },
  {
    id: "welcomeTest",
    access: "settings",
    run: Effect.fn("components.welcomeTest")(function* ({ guild, user }) {
      const welcomes = yield* Welcomes;
      return deferUpdate(
        Effect.flatMap(welcomes.server(guild.guildId), (server) => welcomes.send(guild, server, user)),
      );
    }),
  },
];

const fieldModals = WELCOME_EMBED_BUTTONS.map(
  (name): ModalHandler => ({
    id: `welcomeEmbedEdit_${name}`,
    access: "settings",
    run: (context) => {
      const entries = WELCOME_BUTTON_FIELDS[name]
        .filter(Predicate.isNotUndefined)
        .map((field) => [field, modalText(context.interaction, field)] as const);
      const problems = entries.flatMap(([field, value]) =>
        value === "" ? [] : (welcomeFieldProblem(field, value) ?? []),
      );
      return problems.length > 0
        ? Effect.succeed(replyNotice(problems.join("\n"), "danger"))
        : saveEmbed(context, Object.fromEntries(entries.map(([field, value]) => [field, value || null])));
    },
  }),
);

export const welcomeEmbedModals: ReadonlyArray<ModalHandler> = [
  ...fieldModals,
  {
    id: "welcomeEmbedColor",
    access: "settings",
    run: (context) =>
      saveEmbed(context, { color: hexColor(modalValue(context.interaction, "color"), context.guild) }),
  },
  {
    id: "welcomeEmbedQuickEdit",
    access: "settings",
    run: (context) => {
      const { guild, interaction } = context;
      const cleared = modalList(interaction, "clear");
      return saveEmbed(
        context,
        {
          ...Object.fromEntries(
            CLEARABLE_FIELDS.filter(({ id }) => cleared.includes(id)).map(({ field }) => [field, null]),
          ),
          color: hexColor(modalValue(interaction, "color"), guild),
          timestamp: modalValue(interaction, "timestamp") === true,
        },
        modalValue(interaction, "enabled") === true,
      );
    },
  },
];
