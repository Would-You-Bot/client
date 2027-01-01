import { captureException } from "@sentry/node";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  type MessageActionRowComponentBuilder,
  Routes,
} from "discord.js";
import type { Button } from "../../interfaces";
import {
  actionRow,
  collapsible,
  Colors,
  overflowMenu,
  panel,
  v2,
  type Row,
} from "../../util/Components";

export const welcomeEmbedFields: Record<string, string> = {
  author: "welcomeEmbedAuthorName",
  authorURL: "welcomeEmbedAuthorURL",
  title: "welcomeEmbedTitle",
  titleURL: "welcomeEmbedTitleURL",
  description: "welcomeEmbedDescription",
  content: "welcomeEmbedContent",
  thumbnail: "welcomeEmbedThumbnail",
  image: "welcomeEmbedImage",
  footer: "welcomeEmbedFooterText",
  footerURL: "welcomeEmbedFooterURL",
  color: "welcomeEmbedColor",
};

function t(client: any, guildDb: any, key: string) {
  return client.translation.get(guildDb?.language, key);
}

function makeRow(...components: ButtonBuilder[]) {
  return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
    ...components,
  );
}

function styleFor(value: any) {
  return value ? ButtonStyle.Success : ButtonStyle.Secondary;
}

function fieldButton(
  client: any,
  guildDb: any,
  customId: string,
  labelKey: string,
  value: any,
) {
  return new ButtonBuilder()
    .setCustomId(customId)
    .setLabel(t(client, guildDb, labelKey))
    .setStyle(styleFor(value))
    .setEmoji("1185973664538177557");
}

function contentRow(client: any, guildDb: any) {
  return makeRow(
    fieldButton(
      client,
      guildDb,
      "welcomeEmbedTitle",
      "Settings.button.welcomeEmbedTitle",
      guildDb?.welcomeEmbedTitle,
    ),
    fieldButton(
      client,
      guildDb,
      "welcomeEmbedDescription",
      "Settings.button.welcomeEmbedDescription",
      guildDb?.welcomeEmbedDescription,
    ),
    fieldButton(
      client,
      guildDb,
      "welcomeEmbedContent",
      "Settings.button.welcomeEmbedContent",
      guildDb?.welcomeEmbedContent,
    ),
  );
}

function authorRow(client: any, guildDb: any) {
  return makeRow(
    fieldButton(
      client,
      guildDb,
      "welcomeEmbedAuthorName",
      "Settings.button.welcomeEmbedAuthorName",
      guildDb?.welcomeEmbedAuthorName,
    ),
    fieldButton(
      client,
      guildDb,
      "welcomeEmbedAuthorURL",
      "Settings.button.welcomeEmbedAuthorURL",
      guildDb?.welcomeEmbedAuthorURL,
    ),
    fieldButton(
      client,
      guildDb,
      "welcomeEmbedFooterText",
      "Settings.button.welcomeEmbedFooterText",
      guildDb?.welcomeEmbedFooterText,
    ),
    fieldButton(
      client,
      guildDb,
      "welcomeEmbedFooterURL",
      "Settings.button.welcomeEmbedFooterURL",
      guildDb?.welcomeEmbedFooterURL,
    ),
  );
}

function styleRow(client: any, guildDb: any) {
  return makeRow(
    fieldButton(
      client,
      guildDb,
      "welcomeEmbedThumbnail",
      "Settings.button.welcomeEmbedThumbnail",
      guildDb?.welcomeEmbedThumbnail,
    ),
    fieldButton(
      client,
      guildDb,
      "welcomeEmbedImage",
      "Settings.button.welcomeEmbedImage",
      guildDb?.welcomeEmbedImage,
    ),
    fieldButton(
      client,
      guildDb,
      "welcomeEmbedColor",
      "Settings.button.welcomeEmbedColor",
      guildDb?.welcomeEmbedColor,
    ),
    new ButtonBuilder()
      .setCustomId("welcomeEmbedTimestamp")
      .setLabel(t(client, guildDb, "Settings.button.welcomeEmbedTimestamp"))
      .setStyle(styleFor(guildDb?.welcomeEmbedTimestamp))
      .setEmoji("1185973660465500180"),
  );
}

function optionsRow(client: any, guildDb: any) {
  return makeRow(
    new ButtonBuilder()
      .setCustomId("welcomeEmbedToggle")
      .setLabel(t(client, guildDb, "Settings.button.welcomeEmbedToggle"))
      .setStyle(styleFor(guildDb?.welcomeEmbed))
      .setEmoji("1185973660465500180"),
  );
}

function deleteMenu(client: any, guildDb: any) {
  return overflowMenu([
    {
      label: t(client, guildDb, "Settings.components.common.removeField"),
      items: [
        {
          label: t(client, guildDb, "Settings.button.welcomeEmbedAuthorNameMenu"),
          customId: "welcomeEmbedDelete_author",
          danger: true,
        },
        {
          label: t(client, guildDb, "Settings.button.welcomeEmbedTitleMenu"),
          customId: "welcomeEmbedDelete_title",
          danger: true,
        },
        {
          label: t(
            client,
            guildDb,
            "Settings.button.welcomeEmbedDescriptionMenu",
          ),
          customId: "welcomeEmbedDelete_description",
          danger: true,
        },
        {
          label: t(client, guildDb, "Settings.button.welcomeEmbedContentMenu"),
          customId: "welcomeEmbedDelete_content",
          danger: true,
        },
        {
          label: t(client, guildDb, "Settings.button.welcomeEmbedThumbnailMenu"),
          customId: "welcomeEmbedDelete_thumbnail",
          danger: true,
        },
        {
          label: t(client, guildDb, "Settings.button.welcomeEmbedImageMenu"),
          customId: "welcomeEmbedDelete_image",
          danger: true,
        },
        {
          label: t(
            client,
            guildDb,
            "Settings.button.welcomeEmbedFooterTextMenu",
          ),
          customId: "welcomeEmbedDelete_footer",
          danger: true,
        },
        {
          label: t(client, guildDb, "Settings.button.welcomeEmbedColorMenu"),
          customId: "welcomeEmbedDelete_color",
          danger: true,
        },
      ],
    },
  ]);
}

function footerRow(client: any, guildDb: any): Row {
  return actionRow(
    new ButtonBuilder()
      .setCustomId("welcomeEmbed")
      .setLabel(t(client, guildDb, "Settings.button.welcomeEmbed"))
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("1308672399188820023"),
    new ButtonBuilder()
      .setCustomId("welcomeEmbedQuickEdit")
      .setLabel(t(client, guildDb, "Settings.components.common.quickEdit"))
      .setStyle(ButtonStyle.Primary)
      .setEmoji("✏️"),
  );
}

function accentColor(color: unknown) {
  const value = String(color ?? "").trim();
  if (/^#[0-9a-f]{6}$/i.test(value)) {
    return Number.parseInt(value.slice(1), 16);
  }
  return Colors.brand;
}

const previewPlaceholders: Record<string, string> = {
  "{{user_displayname}}": "User",
  "{{user_tag}}": "user",
  "{{user_avatarUrl}}": "https://cdn.discordapp.com/embed/avatars/5.png",
  "{{@mention}}": "@User",
  "{{guild_name}}": "Server",
  "{{guild_member_count}}": "100",
  "{{guild_iconUrl}}": "https://cdn.discordapp.com/embed/avatars/5.png",
  "{{question}}": "Would you rather...?",
  "{{new_line}}": "\n",
};

function formatPreview(value: unknown) {
  return Object.entries(previewPlaceholders).reduce(
    (message, [placeholder, replacement]) =>
      message.split(placeholder).join(replacement),
    String(value ?? ""),
  );
}

function previewMedia(value: unknown) {
  if (!value) return undefined;
  const resolved = formatPreview(value);
  return /^https?:\/\//i.test(resolved) ? resolved : undefined;
}

function previewState(guildDb: any, overrides: Record<string, any> = {}) {
  return { ...guildDb, ...overrides };
}

function welcomeEmbedPreviewContent(
  client: any,
  guildDb: any,
  overrides: Record<string, any> = {},
) {
  const state = previewState(guildDb, overrides);
  return state.welcomeEmbedContent
    ? formatPreview(state.welcomeEmbedContent)
    : undefined;
}

export function welcomeEmbedPreviewEmbed(
  client: any,
  guildDb: any,
  overrides: Record<string, any> = {},
) {
  const state = previewState(guildDb, overrides);
  const embed = new EmbedBuilder()
    .setColor(accentColor(state.welcomeEmbedColor))
    .setTimestamp(state.welcomeEmbedTimestamp ? Date.now() : null);

  if (state.welcomeEmbedTitle) {
    embed.setTitle(formatPreview(state.welcomeEmbedTitle));
  }
  const titleURL = previewMedia(state.welcomeEmbedTitleURL);
  if (titleURL) embed.setURL(titleURL);
  if (state.welcomeEmbedDescription) {
    embed.setDescription(formatPreview(state.welcomeEmbedDescription));
  }
  const thumbnail = previewMedia(state.welcomeEmbedThumbnail);
  if (thumbnail) embed.setThumbnail(thumbnail);
  const image = previewMedia(state.welcomeEmbedImage);
  if (image) embed.setImage(image);
  if (state.welcomeEmbedAuthorName) {
    const authorIcon = previewMedia(state.welcomeEmbedAuthorURL);
    embed.setAuthor({
      name: formatPreview(state.welcomeEmbedAuthorName),
      ...(authorIcon ? { iconURL: authorIcon } : {}),
    });
  }
  if (state.welcomeEmbedFooterText) {
    const footerIcon = previewMedia(state.welcomeEmbedFooterURL);
    embed.setFooter({
      text: formatPreview(state.welcomeEmbedFooterText),
      ...(footerIcon ? { iconURL: footerIcon } : {}),
    });
  }

  const data = embed.toJSON();
  if (
    !data.title &&
    !data.description &&
    !data.author &&
    !data.footer &&
    !data.thumbnail &&
    !data.image
  ) {
    embed.setDescription(
      t(client, guildDb, "Settings.components.welcomeEmbed.currentValuesDesc"),
    );
  }

  return embed;
}

type PreviewRef = {
  token: string;
  applicationId: string;
  messageId: string;
};

const previewRefs = new Map<string, PreviewRef>();

function previewKey(interaction: any) {
  const guildId = interaction.guildId ?? interaction.guild?.id ?? "dm";
  const channelId = interaction.channelId ?? interaction.channel?.id ?? "dm";
  const userId = interaction.user?.id ?? "unknown";
  return `${guildId}:${channelId}:${userId}`;
}

function previewApplicationId(client: any, interaction: any) {
  return String(
    interaction.applicationId ?? client.application?.id ?? client.user?.id,
  );
}

function isUnknownMessage(error: any) {
  return error?.code === 10008 || error?.status === 404;
}

async function deletePreview(client: any, ref: PreviewRef) {
  await client.rest.delete(
    Routes.webhookMessage(ref.applicationId, ref.token, ref.messageId),
    { auth: false },
  );
}

async function patchPreview(
  client: any,
  ref: PreviewRef,
  content: string | undefined,
  embed: EmbedBuilder,
) {
  await client.rest.patch(
    Routes.webhookMessage(ref.applicationId, ref.token, ref.messageId),
    {
      body: {
        content: content ?? null,
        embeds: [embed.toJSON()],
        allowed_mentions: { parse: [] },
      },
      auth: false,
    },
  );
}

async function sendPreview(
  client: any,
  interaction: any,
  guildDb: any,
  overrides: Record<string, any> = {},
) {
  const key = previewKey(interaction);
  const content = welcomeEmbedPreviewContent(client, guildDb, overrides);
  const embed = welcomeEmbedPreviewEmbed(client, guildDb, overrides);
  const message = await interaction.followUp({
    content: content ?? undefined,
    embeds: [embed],
    flags: MessageFlags.Ephemeral,
    allowedMentions: { parse: [] },
  });

  if (!message?.id) return;
  previewRefs.set(key, {
    token: interaction.token,
    applicationId: previewApplicationId(client, interaction),
    messageId: message.id,
  });
}

export async function openWelcomeEmbedPreview(
  client: any,
  interaction: any,
  guildDb: any,
) {
  const key = previewKey(interaction);
  const oldRef = previewRefs.get(key);
  previewRefs.delete(key);
  if (oldRef) {
    await deletePreview(client, oldRef).catch((err) => captureException(err));
  }
  await sendPreview(client, interaction, guildDb).catch((err) =>
    captureException(err),
  );
}

export async function syncWelcomeEmbedPreview(
  client: any,
  interaction: any,
  guildDb: any,
  overrides: Record<string, any> = {},
) {
  const key = previewKey(interaction);
  const ref = previewRefs.get(key);
  const content = welcomeEmbedPreviewContent(client, guildDb, overrides);
  const embed = welcomeEmbedPreviewEmbed(client, guildDb, overrides);

  if (!ref) {
    await sendPreview(client, interaction, guildDb, overrides).catch((err) =>
      captureException(err),
    );
    return;
  }

  try {
    await patchPreview(client, ref, content, embed);
  } catch (err) {
    previewRefs.delete(key);
    if (!isUnknownMessage(err)) {
      await deletePreview(client, ref).catch(() => {});
    }
    await sendPreview(client, interaction, guildDb, overrides).catch(
      (sendErr) => captureException(sendErr),
    );
  }
}

export function clearWelcomeEmbedPreviewByMessageId(messageId: string) {
  if (!messageId) return;
  for (const [key, ref] of previewRefs) {
    if (ref.messageId === messageId) previewRefs.delete(key);
  }
}

export async function closeWelcomeEmbedPreview(
  client: any,
  interaction: any,
) {
  const key = previewKey(interaction);
  const ref = previewRefs.get(key);
  if (!ref) return;
  previewRefs.delete(key);
  await deletePreview(client, ref).catch((err) => {
    if (!isUnknownMessage(err)) captureException(err);
  });
}

export function welcomeEmbedCard(
  client: any,
  guildDb: any,
  overrides: Record<string, any> = {},
) {
  const state = previewState(guildDb, overrides);
  const children = [
    collapsible([
      {
        label: t(client, guildDb, "Settings.components.welcomeEmbed.content"),
        description: t(
          client,
          guildDb,
          "Settings.components.welcomeEmbed.contentDesc",
        ),
        children: [contentRow(client, state)],
      },
      {
        label: t(client, guildDb, "Settings.components.welcomeEmbed.authorFooter"),
        description: t(
          client,
          guildDb,
          "Settings.components.welcomeEmbed.authorFooterDesc",
        ),
        children: [authorRow(client, state)],
      },
      {
        label: t(client, guildDb, "Settings.components.welcomeEmbed.mediaStyle"),
        description: t(
          client,
          guildDb,
          "Settings.components.welcomeEmbed.mediaStyleDesc",
        ),
        children: [styleRow(client, state)],
      },
      {
        label: t(client, guildDb, "Settings.components.welcomeEmbed.options"),
        description: t(
          client,
          guildDb,
          "Settings.components.welcomeEmbed.optionsDesc",
        ),
        children: [optionsRow(client, state)],
      },
      {
        label: t(
          client,
          guildDb,
          "Settings.components.welcomeEmbed.removeFields",
        ),
        description: t(
          client,
          guildDb,
          "Settings.components.welcomeEmbed.removeFieldsDesc",
        ),
        children: [actionRow(deleteMenu(client, state))],
      },
    ]),
  ];

  return panel({
    title: t(client, guildDb, "Settings.embed.welcomeTitle"),
    color: accentColor(state.welcomeEmbedColor),
    children,
    rows: [footerRow(client, state)],
  });
}

export function welcomeEmbedPayload(
  client: any,
  guildDb: any,
  overrides: Record<string, any> = {},
) {
  return v2(welcomeEmbedCard(client, guildDb, overrides));
}

const button: Button = {
  name: "welcomeEmbedEdit",
  cooldown: false,
  execute: async (interaction, client, guildDb) => {
    await interaction.update(welcomeEmbedPayload(client, guildDb));
    await openWelcomeEmbedPreview(client, interaction, guildDb);
  },
};

export default button;
