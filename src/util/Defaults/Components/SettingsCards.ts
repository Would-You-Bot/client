import {
  ButtonBuilder,
  ButtonStyle,
  type MessageActionRowComponentBuilder,
  OverflowMenuBuilder,
} from "discord.js";
import type { IGuildModel } from "../../Models/guildModel";
import type WouldYou from "../../wouldYou";
import {
  actionRow,
  collapsible,
  Colors,
  overflowMenu,
  panel,
  text,
  type Row,
} from "../../Components";

type GuildOverrides = Partial<IGuildModel>;

function tr(
  client: WouldYou,
  guildDb: IGuildModel,
  key: string,
  data?: Record<string, any>,
) {
  return client.translation.get(guildDb?.language, key, data);
}

function button(
  customId: string,
  label: string,
  style: ButtonStyle,
  emoji?: string,
  disabled = false,
) {
  const builder = new ButtonBuilder()
    .setCustomId(customId)
    .setLabel(label)
    .setStyle(style);
  if (emoji) builder.setEmoji(emoji);
  if (disabled) builder.setDisabled(true);
  return builder;
}

function row(
  ...components: (ButtonBuilder | OverflowMenuBuilder)[]
): Row {
  return actionRow(...(components as MessageActionRowComponentBuilder[]));
}

function footer(client: WouldYou, guildDb: IGuildModel) {
  return tr(client, guildDb, "Settings.embed.footer");
}

function toggled(value: boolean, on = ButtonStyle.Success) {
  return value ? on : ButtonStyle.Secondary;
}

function truncate(value: string, maxLength: number) {
  const cleaned = value.replace(/\n/g, " ");
  return cleaned.length > maxLength
    ? `${cleaned.substring(0, maxLength)}...`
    : cleaned;
}

export function settingsNavMenu(
  client: WouldYou,
  guildDb: IGuildModel,
  quickEdit = false,
) {
  const key = (name: string) => `Settings.components.${name}`;
  const groups: {
    label?: string;
    items: {
      label: string;
      customId?: string;
      description?: string;
      emoji?: string;
      danger?: boolean;
    }[];
  }[] = [];

  if (quickEdit) {
    groups.push({
      label: tr(client, guildDb, key("common.quickActions")),
      items: [
        {
          label: tr(client, guildDb, key("common.quickEdit")),
          description: tr(client, guildDb, key("common.quickEditDesc")),
          customId: "dailyQuickEdit",
          emoji: "✏️",
        },
      ],
    });
  }

  groups.push({
    label: tr(client, guildDb, key("nav.settings")),
    items: [
      {
        label: tr(client, guildDb, key("nav.daily")),
        description: tr(client, guildDb, key("nav.dailyDesc")),
        customId: "settingsMenu_daily",
        emoji: "🗓️",
      },
      {
        label: tr(client, guildDb, key("nav.buttons")),
        description: tr(client, guildDb, key("nav.buttonsDesc")),
        customId: "settingsMenu_buttons",
        emoji: "⏱️",
      },
      {
        label: tr(client, guildDb, key("nav.commands")),
        description: tr(client, guildDb, key("nav.commandsDesc")),
        customId: "settingsMenu_commands",
        emoji: "⌨️",
      },
      {
        label: tr(client, guildDb, key("nav.questions")),
        description: tr(client, guildDb, key("nav.questionsDesc")),
        customId: "settingsMenu_questions",
        emoji: "❓",
      },
      {
        label: tr(client, guildDb, key("nav.welcome")),
        description: tr(client, guildDb, key("nav.welcomeDesc")),
        customId: "settingsMenu_welcome",
        emoji: "👋",
      },
      {
        label: tr(client, guildDb, key("nav.utility")),
        description: tr(client, guildDb, key("nav.utilityDesc")),
        customId: "settingsMenu_utility",
        emoji: "🛠️",
      },
    ],
  });

  return overflowMenu(groups);
}

export function promptCard(content: string, rows: Row[] = [], title?: string) {
  return panel({
    title,
    description: content,
    color: Colors.brand,
    rows,
  });
}

export function permissionErrorCard(client: WouldYou, guildDb: IGuildModel) {
  return panel({
    title: "Error!",
    description: guildDb.customPerm
      ? tr(client, guildDb, "Language.embed.errorRole", {
          role: `<@&${guildDb.customPerm}>`,
        })
      : tr(client, guildDb, "Language.embed.error"),
    color: Colors.danger,
    footer: footer(client, guildDb),
  });
}

export function dailySettingsCard(
  client: WouldYou,
  guildDb: IGuildModel,
  overrides: GuildOverrides = {},
) {
  const state = { ...guildDb, ...overrides };

  const summary = [
    `${tr(client, guildDb, "Settings.embed.dailyChannel")}: ${state.dailyChannel ? `<#${state.dailyChannel}>` : ":x:"}`,
    `${tr(client, guildDb, "Settings.embed.dailyRole")}: ${state.dailyRole ? `<@&${state.dailyRole}>` : ":x:"}`,
    `${tr(client, guildDb, "Settings.embed.dailyType")}: ${state.customTypes}`,
    `${tr(client, guildDb, "Settings.embed.dailyTimezone")}: ${state.dailyTimezone}`,
    `${tr(client, guildDb, "Settings.embed.dailyInterval")}: ${state.dailyInterval}`,
    `${tr(client, guildDb, "Settings.embed.dailyThread")}: ${state.dailyThread ? ":white_check_mark:" : ":x:"}`,
    `${tr(client, guildDb, "Settings.embed.autoPin")}: ${state.autoPin ? ":white_check_mark:" : ":x:"}`,
    `${tr(client, guildDb, "Settings.embed.dailyMsg")}: ${state.dailyMsg ? ":white_check_mark:" : ":x:"}`,
  ].join("\n");

  const children = [
    collapsible([
      {
        label: tr(client, guildDb, "Settings.components.common.overview"),
        description: tr(client, guildDb, "Settings.components.daily.overviewDesc"),
        expanded: true,
        children: [text(summary)],
      },
      {
        label: tr(client, guildDb, "Settings.components.daily.channelType"),
        description: tr(client, guildDb, "Settings.components.daily.channelTypeDesc"),
        children: [
          row(
            button(
              "dailyChannel",
              tr(client, guildDb, "Settings.button.dailyChannel"),
              toggled(Boolean(state.dailyChannel), ButtonStyle.Primary),
              "1185973667973320775",
            ),
            button(
              "dailyRole",
              tr(client, guildDb, "Settings.button.dailyRole"),
              toggled(Boolean(state.dailyRole), ButtonStyle.Primary),
              "1185973666811478117",
            ),
            button(
              "dailyType",
              tr(client, guildDb, "Settings.button.dailyType"),
              ButtonStyle.Primary,
              "1185973664538177557",
            ),
            button(
              "dailyQuestionType",
              tr(client, guildDb, "Settings.button.dailyQuestionType"),
              ButtonStyle.Primary,
              "1185973664538177557",
            ),
          ),
        ],
      },
      {
        label: tr(client, guildDb, "Settings.components.daily.schedule"),
        description: tr(client, guildDb, "Settings.components.daily.scheduleDesc", {
          timezone: state.dailyTimezone,
          interval: state.dailyInterval,
          days: state.excludedDays.length
            ? state.excludedDays.map((day) => day + 1).join(", ")
            : tr(client, guildDb, "Settings.components.common.daysAll"),
        }),
        children: [
          row(
            button(
              "dailyTimezone",
              tr(client, guildDb, "Settings.button.dailyTimezone"),
              toggled(Boolean(state.dailyTimezone)),
              "1185973663674150912",
            ),
            button(
              "dailyInterval",
              tr(client, guildDb, "Settings.button.dailyInterval"),
              toggled(Boolean(state.dailyInterval)),
              "1185973661736374405",
            ),
            button(
              "daySelection",
              tr(client, guildDb, "Settings.button.daySelect"),
              ButtonStyle.Success,
              "1220826970133368842",
            ),
          ),
        ],
      },
      {
        label: tr(client, guildDb, "Settings.components.daily.toggles"),
        description: tr(client, guildDb, "Settings.components.daily.togglesDesc"),
        children: [
          row(
            button(
              "dailyThread",
              tr(client, guildDb, "Settings.button.dailyThread"),
              toggled(state.dailyThread),
              "1185973669059633304",
            ),
            button(
              "autoPin",
              tr(client, guildDb, "Settings.button.autoPin"),
              toggled(state.autoPin),
              "1189521962318450698",
            ),
            button(
              "dailyMsg",
              tr(client, guildDb, "Settings.button.dailyMsg"),
              toggled(state.dailyMsg),
              "1185973660465500180",
            ),
          ),
        ],
      },
    ]),
  ];

  return panel({
    title: tr(client, guildDb, "Settings.embed.dailyTitle"),
    color: Colors.brand,
    footer: footer(client, guildDb),
    footerSeparator: false,
    children,
    headerAccessory: settingsNavMenu(client, guildDb, true),
  });
}

export function commandSettingsCard(
  client: WouldYou,
  guildDb: IGuildModel,
  overrides: GuildOverrides = {},
  titleKey = "Settings.embed.generalTitle",
) {
  const state = { ...guildDb, ...overrides };

  const summary = [
    `${tr(client, guildDb, "Settings.embed.commandType")}: ${state.commandType}`,
    state.commandType === "Command"
      ? tr(client, guildDb, "Settings.embed.commandType1")
      : tr(client, guildDb, "Settings.embed.commandType2"),
    `${tr(client, guildDb, "Settings.embed.commandBy")}: ${state.commandBy}`,
    state.commandBy === "Guild"
      ? tr(client, guildDb, "Settings.embed.replayBy2")
      : tr(client, guildDb, "Settings.embed.replayBy1"),
    `${tr(client, guildDb, "Settings.embed.command")}: ${state.commandCooldown / 1000}s`,
  ].join("\n");

  const children = [
    collapsible([
      {
        label: tr(client, guildDb, "Settings.components.common.overview"),
        description: tr(client, guildDb, "Settings.components.commands.overviewDesc"),
        expanded: true,
        children: [text(summary)],
      },
      {
        label: tr(client, guildDb, "Settings.components.commands.options"),
        description: tr(client, guildDb, "Settings.components.commands.optionsDesc"),
        children: [
          row(
            button(
              "commandType",
              tr(client, guildDb, "Settings.button.commandType"),
              ButtonStyle.Primary,
              "1207774450658050069",
            ),
            button(
              "commandBy",
              tr(client, guildDb, "Settings.button.commandBy"),
              ButtonStyle.Primary,
              "1207778786976989244",
            ),
            button(
              "commandCooldown",
              tr(client, guildDb, "Settings.button.commandCooldown"),
              toggled(Boolean(state.commandCooldown)),
              "1185973661736374405",
            ),
          ),
        ],
      },
    ]),
  ];

  return panel({
    title: tr(client, guildDb, titleKey),
    color: Colors.brand,
    footer: footer(client, guildDb),
    footerSeparator: false,
    children,
    headerAccessory: settingsNavMenu(client, guildDb),
  });
}

export function replaySettingsCard(
  client: WouldYou,
  guildDb: IGuildModel,
  options: GuildOverrides & { titleKey?: string } = {},
) {
  const { titleKey = "Settings.embed.generalTitle", ...overrides } = options;
  const state = { ...guildDb, ...overrides };

  const channelList = [...(state.replayChannels ?? [])]
    .sort((a, b) => Number(b.cooldown) / 1000 - Number(a.cooldown) / 1000)
    .map((c) => `<#${c.id}>: ${Number(c.cooldown) / 1000}s`)
    .join("\n");

  const summary = [
    `${tr(client, guildDb, "Settings.embed.replayType")}: ${state.replayType}`,
    `${tr(client, guildDb, "Settings.embed.replayBy")}: ${state.replayBy}`,
    state.replayBy === "Guild"
      ? tr(client, guildDb, "Settings.embed.replayBy2")
      : tr(client, guildDb, "Settings.embed.replayBy1"),
    state.replayType === "Channels"
      ? `${tr(client, guildDb, "Settings.embed.replayChannels")}: ${
          channelList ||
          tr(client, guildDb, "Settings.embed.replayChannelsNone")
        }`
      : `${tr(client, guildDb, "Settings.embed.replayCooldown")}: ${state.replayCooldown / 1000}s`,
  ].join("\n");

  const controls =
    state.replayType === "Channels"
      ? row(
          button(
            "replayChannels",
            tr(client, guildDb, "Settings.button.replayCooldown"),
            ButtonStyle.Primary,
            "1185973661736374405",
          ),
          button(
            "replayDeleteChannels",
            tr(client, guildDb, "Settings.button.replayDeleteChannels"),
            ButtonStyle.Danger,
            "1207774452230787182",
          ),
        )
      : row(
          button(
            "replayCooldown",
            tr(client, guildDb, "Settings.button.replayCooldown"),
            toggled(Boolean(state.replayCooldown)),
            "1185973661736374405",
          ),
        );

  const children = [
    collapsible([
      {
        label: tr(client, guildDb, "Settings.components.common.overview"),
        description: tr(client, guildDb, "Settings.components.replay.overviewDesc"),
        expanded: true,
        children: [text(summary)],
      },
      {
        label: tr(client, guildDb, "Settings.components.commands.options"),
        description: tr(client, guildDb, "Settings.components.commands.optionsDesc"),
        children: [
          row(
            button(
              "replayType",
              tr(client, guildDb, "Settings.button.replayType"),
              ButtonStyle.Primary,
              "1207774450658050069",
            ),
            button(
              "replayBy",
              tr(client, guildDb, "Settings.button.replayBy"),
              ButtonStyle.Primary,
              "1207778786976989244",
            ),
          ),
          controls,
        ],
      },
    ]),
  ];

  return panel({
    title: tr(client, guildDb, titleKey),
    color: Colors.brand,
    footer: footer(client, guildDb),
    footerSeparator: false,
    children,
    headerAccessory: settingsNavMenu(client, guildDb),
  });
}

export function utilitySettingsCard(
  client: WouldYou,
  guildDb: IGuildModel,
  overrides: GuildOverrides = {},
) {
  const state = { ...guildDb, ...overrides };

  const summary = [
    `${tr(client, guildDb, "Settings.embed.customPerm")}: ${state.customPerm ? `<@&${state.customPerm}>` : ":x:"}`,
    `${tr(client, guildDb, "Settings.embed.username")}: ${state.webhookName || ":x:"}`,
    `${tr(client, guildDb, "Settings.embed.avatar")}: ${state.webhookAvatar ? `[Image](<${state.webhookAvatar}>)` : ":x:"}`,
    `${tr(client, guildDb, "Settings.embed.classicMode")}: ${state.classicMode ? ":x:" : ":white_check_mark:"}`,
  ].join("\n");

  const children = [
    collapsible([
      {
        label: tr(client, guildDb, "Settings.components.common.overview"),
        description: tr(client, guildDb, "Settings.components.utility.overviewDesc"),
        expanded: true,
        children: [text(summary)],
      },
      {
        label: tr(client, guildDb, "Settings.components.utility.permissions"),
        description: tr(client, guildDb, "Settings.components.utility.permissionsDesc"),
        children: [
          row(
            button(
              "customPerm",
              tr(client, guildDb, "Settings.button.customPerm"),
              toggled(Boolean(state.customPerm)),
              "1256977616242606091",
            ),
          ),
        ],
      },
      {
        label: tr(client, guildDb, "Settings.components.utility.webhook"),
        description: tr(client, guildDb, "Settings.components.utility.webhookDesc"),
        children: [
          row(
            button(
              "webhookName",
              tr(client, guildDb, "Settings.button.name"),
              toggled(Boolean(state.webhookName)),
              "1185973660465500180",
            ),
            button(
              "webhookAvatar",
              tr(client, guildDb, "Settings.button.avatar"),
              toggled(Boolean(state.webhookAvatar)),
              "1207801424503644260",
            ),
          ),
        ],
      },
      {
        label: tr(client, guildDb, "Settings.components.utility.classic"),
        description: tr(client, guildDb, "Settings.components.utility.classicDesc"),
        children: [
          row(
            button(
              "classicMode",
              tr(client, guildDb, "Settings.button.classicMode"),
              state.classicMode ? ButtonStyle.Secondary : ButtonStyle.Success,
              "1256977616242606091",
            ),
          ),
        ],
      },
    ]),
  ];

  return panel({
    title: tr(client, guildDb, "Settings.embed.utilityTitle"),
    color: Colors.brand,
    footer: footer(client, guildDb),
    footerSeparator: false,
    children,
    headerAccessory: settingsNavMenu(client, guildDb),
  });
}

export function questionSettingsCard(
  client: WouldYou,
  guildDb: IGuildModel,
  overrides: GuildOverrides = {},
) {
  const state = { ...guildDb, ...overrides };
  const channelSettings =
    state.channelTypes
      .map((ch) => `<#${ch.channelId}>: ${ch.questionType}`)
      .join("\n") || tr(client, guildDb, "Settings.embed.noChannel");

  const summary = [
    `${tr(client, guildDb, "Settings.embed.globalType")} ${state.customTypes}`,
    `${tr(client, guildDb, "Settings.embed.wyrSplit")} ${state.wyrSplit ? ":white_check_mark:" : ":x:"}`,
    tr(client, guildDb, "Settings.embed.channelType"),
    channelSettings,
  ].join("\n");

  const children = [
    collapsible([
      {
        label: tr(client, guildDb, "Settings.components.common.overview"),
        description: tr(client, guildDb, "Settings.components.questions.overviewDesc"),
        expanded: true,
        children: [text(summary)],
      },
      {
        label: tr(client, guildDb, "Settings.components.questions.global"),
        description: tr(client, guildDb, "Settings.components.questions.globalDesc"),
        children: [
          row(
            button(
              "customTypes",
              tr(client, guildDb, "Settings.button.globalType"),
              ButtonStyle.Primary,
            ),
          ),
        ],
      },
      {
        label: tr(client, guildDb, "Settings.components.questions.perChannel"),
        description: tr(client, guildDb, "Settings.components.questions.perChannelDesc"),
        children: [
          row(
            button(
              "setPerChannel",
              tr(client, guildDb, "Settings.button.channelType"),
              ButtonStyle.Secondary,
            ),
          ),
        ],
      },
      {
        label: tr(client, guildDb, "Settings.components.questions.rather"),
        description: tr(client, guildDb, "Settings.components.questions.ratherDesc"),
        children: [
          text(
            tr(client, guildDb, "Settings.components.questions.ratherExperimental"),
          ),
          row(
            button(
              "wyrSplit",
              tr(client, guildDb, "Settings.button.wyrSplit"),
              toggled(state.wyrSplit),
            ),
          ),
        ],
      },
    ]),
  ];

  return panel({
    title: tr(client, guildDb, "Settings.embed.questionTitle"),
    color: Colors.brand,
    footer: footer(client, guildDb),
    footerSeparator: false,
    children,
    headerAccessory: settingsNavMenu(client, guildDb),
  });
}

export function welcomeSettingsCard(
  client: WouldYou,
  guildDb: IGuildModel,
  overrides: GuildOverrides = {},
) {
  const state = { ...guildDb, ...overrides };

  const summary = [
    `${tr(client, guildDb, "Settings.embed.welcome")}: ${state.welcome ? ":white_check_mark:" : ":x:"}`,
    `${tr(client, guildDb, "Settings.embed.welcomePing")}: ${state.welcomePing ? ":white_check_mark:" : ":x:"}`,
    `${tr(client, guildDb, "Settings.embed.dailyType")}: ${state.welcomeType}`,
    `${tr(client, guildDb, "Settings.embed.welcomeChannel")}: ${state.welcomeChannel ? `<#${state.welcomeChannel}>` : ":x:"}`,
    `${tr(client, guildDb, "Settings.embed.welcomeMessage")}: ${state.welcomeMessage ? truncate(state.welcomeMessage, 100) : ":x:"}`,
  ].join("\n");

  const testEnabled = Boolean(state.welcomeChannel && state.welcome);

  const children = [
    collapsible([
      {
        label: tr(client, guildDb, "Settings.components.common.overview"),
        description: tr(client, guildDb, "Settings.components.welcome.overviewDesc"),
        expanded: true,
        children: [text(summary)],
      },
      {
        label: tr(client, guildDb, "Settings.components.welcome.delivery"),
        description: tr(client, guildDb, "Settings.components.welcome.deliveryDesc"),
        children: [
          row(
            button(
              "welcome",
              tr(client, guildDb, "Settings.button.welcome"),
              toggled(state.welcome),
              "1185973660465500180",
            ),
            button(
              "welcomePing",
              tr(client, guildDb, "Settings.button.welcomePing"),
              toggled(state.welcomePing),
              "1185973660465500180",
            ),
            button(
              "welcomeType",
              tr(client, guildDb, "Settings.button.dailyType"),
              ButtonStyle.Primary,
              "1185973664538177557",
            ),
          ),
          row(
            button(
              "welcomeChannel",
              tr(client, guildDb, "Settings.button.welcomeChannel"),
              toggled(Boolean(state.welcomeChannel), ButtonStyle.Primary),
              "1185973667973320775",
            ),
            button(
              "welcomeTest",
              tr(client, guildDb, "Settings.button.welcomeTest"),
              testEnabled ? ButtonStyle.Primary : ButtonStyle.Secondary,
              "1207800685928910909",
              !testEnabled,
            ),
          ),
        ],
      },
      {
        label: tr(client, guildDb, "Settings.components.welcome.message"),
        description: tr(client, guildDb, "Settings.components.welcome.messageDesc"),
        children: [
          row(
            button(
              "welcomeMessage",
              tr(client, guildDb, "Settings.button.welcomeMessage"),
              toggled(Boolean(state.welcomeMessage), ButtonStyle.Primary),
              "1207801424503644260",
            ),
            button(
              "welcomeEmbedEdit",
              tr(client, guildDb, "Settings.button.welcomeEmbedEdit"),
              ButtonStyle.Primary,
              "1308673732478238740",
            ),
            button(
              "welcomePlaceholders",
              tr(client, guildDb, "Settings.button.welcomePlaceholders"),
              ButtonStyle.Primary,
              "1207801424503644260",
            ),
          ),
        ],
      },
    ]),
  ];

  return panel({
    title: tr(client, guildDb, "Settings.embed.welcomeTitle"),
    color: Colors.brand,
    footer: footer(client, guildDb),
    footerSeparator: false,
    children,
    headerAccessory: settingsNavMenu(client, guildDb),
  });
}

export function privacyCard(client: WouldYou, guildDb: IGuildModel, enabled: boolean) {
  const language = guildDb?.language ?? "en_EN";
  const description = `${tr(client, guildDb, "Privacy.desc")}\n\n${tr(client, guildDb, "Privacy.status")} ${
    enabled ? tr(client, guildDb, "Privacy.on") : tr(client, guildDb, "Privacy.off")
  }`;

  const rows = [
    row(
      button(
        "privacy",
        tr(
          client,
          guildDb,
          enabled ? "Privacy.turnOff" : "Privacy.turnOn",
        ),
        enabled ? ButtonStyle.Danger : ButtonStyle.Success,
      ),
    ),
  ];

  return panel({
    title: client.translation.get(language, "Privacy.settings"),
    description,
    color: Colors.brand,
    footer: footer(client, guildDb),
    rows,
  });
}
