import type { Translator } from "@would-you/content";
import type { Guild } from "@would-you/domain";
import { type APIContainerComponent, ButtonStyle, ComponentType } from "discord-api-types/v10";
import { EMOJIS } from "../../constants/emojis.ts";
import { CLEARABLE_FIELDS, type WelcomeEmbedButton, type WelcomeEmbedText } from "../../constants/welcome.ts";
import type { MessageBody, PanelChild } from "../../types/message.ts";
import {
  button,
  collapsible,
  overflowMenu,
  panel,
  relativeTime,
  row,
  text,
  v2,
} from "../../utils/components.ts";
import { fillPlaceholders, SAMPLE_VALUES } from "../../utils/placeholders.ts";
import { buildWelcomeEmbed, embedColor } from "../../utils/welcome-embed.ts";
import { toggled } from "./layout.ts";

const previewPanel = (t: Translator, { welcomeEmbed }: Guild): APIContainerComponent => {
  const embed = buildWelcomeEmbed(welcomeEmbed, SAMPLE_VALUES);
  const heading = [
    embed?.author === undefined ? "" : `-# **${embed.author.name}**`,
    embed?.title === undefined
      ? ""
      : `### ${embed.url === undefined ? embed.title : `[${embed.title}](${embed.url})`}`,
    embed?.description ?? "",
  ]
    .filter((line) => line !== "")
    .join("\n");
  const body = text(heading === "" ? t("Settings.components.welcomeEmbed.currentValuesDesc") : heading);
  const children: ReadonlyArray<PanelChild> = [
    embed?.thumbnail === undefined
      ? body
      : {
          type: ComponentType.Section,
          components: [body],
          accessory: { type: ComponentType.Thumbnail, media: { url: embed.thumbnail.url } },
        },
  ];
  const footer = [embed?.footer?.text ?? "", embed?.timestamp === undefined ? "" : relativeTime(new Date())]
    .filter((part) => part !== "")
    .join(" • ");
  return panel({
    color: embedColor(welcomeEmbed.color),
    children,
    image: embed?.image?.url,
    footer,
    divider: false,
  });
};

export const welcomeEmbedEditor = (t: Translator, guild: Guild): MessageBody => {
  const { welcomeEmbed } = guild;
  const edit = (name: WelcomeEmbedButton | "Color", field: WelcomeEmbedText) =>
    button(
      `welcomeEmbed${name}`,
      t(`Settings.button.welcomeEmbed${name}`),
      toggled(welcomeEmbed[field] !== null),
      {
        emoji: EMOJIS.type,
      },
    );
  const section = (name: "content" | "authorFooter" | "mediaStyle" | "options" | "removeFields") => ({
    label: t(`Settings.components.welcomeEmbed.${name}`),
    description: t(`Settings.components.welcomeEmbed.${name}Desc`),
  });

  const editor = panel({
    title: t("Settings.embed.welcomeTitle"),
    color: embedColor(welcomeEmbed.color),
    children: [
      collapsible([
        {
          ...section("content"),
          children: [
            row(edit("Title", "title"), edit("Description", "description"), edit("Content", "content")),
          ],
        },
        {
          ...section("authorFooter"),
          children: [
            row(
              edit("AuthorName", "authorName"),
              edit("AuthorURL", "authorUrl"),
              edit("FooterText", "footerText"),
              edit("FooterURL", "footerUrl"),
            ),
          ],
        },
        {
          ...section("mediaStyle"),
          children: [
            row(
              edit("Thumbnail", "thumbnail"),
              edit("Image", "image"),
              edit("Color", "color"),
              button(
                "welcomeEmbedTimestamp",
                t("Settings.button.welcomeEmbedTimestamp"),
                toggled(welcomeEmbed.timestamp),
                { emoji: EMOJIS.toggle },
              ),
            ),
          ],
        },
        {
          ...section("options"),
          children: [
            row(
              button(
                "welcomeEmbedToggle",
                t("Settings.button.welcomeEmbedToggle"),
                toggled(guild.welcomeEmbedEnabled),
                { emoji: EMOJIS.toggle },
              ),
            ),
          ],
        },
        {
          ...section("removeFields"),
          children: [
            row(
              overflowMenu([
                {
                  label: t("Settings.components.common.removeField"),
                  items: CLEARABLE_FIELDS.map(({ id, label, suffix }) => ({
                    label: `${t(label)}${suffix}`,
                    customId: `welcomeEmbedDelete_${id}`,
                    danger: true,
                  })),
                },
              ]),
            ),
          ],
        },
      ]),
    ],
    rows: [
      row(
        button("welcomeEmbed", t("Settings.button.welcomeEmbed"), ButtonStyle.Secondary, {
          emoji: EMOJIS.back,
        }),
        button("welcomeEmbedQuickEdit", t("Settings.components.common.quickEdit"), ButtonStyle.Primary, {
          emoji: "✏️",
        }),
      ),
    ],
  });
  const content = welcomeEmbed.content === null ? "" : fillPlaceholders(welcomeEmbed.content, SAMPLE_VALUES);
  const message = v2([editor, previewPanel(t, guild)]);
  return content === ""
    ? message
    : {
        ...message,
        components: [...(message.components ?? []).slice(0, 1), text(content), previewPanel(t, guild)],
      };
};
