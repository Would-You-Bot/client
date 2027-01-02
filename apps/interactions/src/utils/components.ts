import {
  type APIActionRowComponent,
  type APIButtonComponent,
  type APIChannelSelectComponent,
  type APICollapsibleComponent,
  type APIComponentInCollapsibleItem,
  type APIComponentInMessageActionRow,
  type APIContainerComponent,
  type APIMessageComponentEmoji,
  type APIOverflowMenuComponent,
  type APIRoleSelectComponent,
  type APISelectMenuOption,
  type APIStringSelectComponent,
  type APITextDisplayComponent,
  type APIThumbnailComponent,
  type APIUserSelectComponent,
  ButtonStyle,
  ChannelType,
  ComponentType,
  MenuActionItemStyle,
  MessageFlags,
  SeparatorSpacingSize,
} from "discord-api-types/v10";
import { COLORS, type Tone } from "../constants/colors.ts";
import type { MessageBody, PanelChild } from "../types/message.ts";
import { defined } from "./defined.ts";

export type Row = APIActionRowComponent<APIComponentInMessageActionRow>;

type ButtonTone = Exclude<ButtonStyle, ButtonStyle.Link | ButtonStyle.Premium>;

interface MenuItem {
  readonly label: string;
  readonly description?: string;
  readonly emoji?: string;
  readonly customId?: string;
  readonly url?: string;
  readonly danger?: boolean;
}

interface CollapsibleItem {
  readonly label: string;
  readonly description?: string;
  readonly expanded?: boolean;
  readonly children: APIComponentInCollapsibleItem[];
}

interface PanelOptions {
  readonly title?: string | undefined;
  readonly description?: string | undefined;
  readonly color?: number | undefined;
  readonly menu?: APIOverflowMenuComponent;
  readonly thumbnail?: string | undefined;
  readonly children?: ReadonlyArray<PanelChild>;
  readonly image?: string | undefined;
  readonly rows?: ReadonlyArray<Row>;
  readonly footer?: string | undefined;
  readonly timestamp?: boolean | undefined;
  readonly divider?: boolean;
}

const emojiOf = (emoji: string): APIMessageComponentEmoji =>
  /^\d{15,}$/.test(emoji) ? { id: emoji } : { name: emoji };

const optionalEmoji = (emoji: string | undefined) => (emoji === undefined ? undefined : emojiOf(emoji));

export const text = (content: string): APITextDisplayComponent => ({
  type: ComponentType.TextDisplay,
  content,
});

export const row = (...components: APIComponentInMessageActionRow[]): Row => ({
  type: ComponentType.ActionRow,
  components,
});

export const button = (
  customId: string,
  label: string,
  style: ButtonTone = ButtonStyle.Secondary,
  { disabled, emoji }: { readonly emoji?: string; readonly disabled?: boolean } = {},
): APIButtonComponent =>
  defined({
    type: ComponentType.Button as const,
    custom_id: customId,
    label,
    style,
    emoji: optionalEmoji(emoji),
    disabled: disabled || undefined,
  });

export const emojiButton = (customId: string, emoji: string, style: ButtonTone): APIButtonComponent => ({
  type: ComponentType.Button,
  custom_id: customId,
  style,
  emoji: emojiOf(emoji),
});

export const linkButton = (label: string, url: string, emoji?: string): APIButtonComponent =>
  defined({
    type: ComponentType.Button as const,
    style: ButtonStyle.Link as const,
    label,
    url,
    emoji: optionalEmoji(emoji),
  });

export const channelSelect = (customId: string, placeholder: string): APIChannelSelectComponent => ({
  type: ComponentType.ChannelSelect,
  custom_id: customId,
  placeholder,
  channel_types: [ChannelType.GuildText],
});

export const roleSelect = (customId: string, placeholder: string): APIRoleSelectComponent => ({
  type: ComponentType.RoleSelect,
  custom_id: customId,
  placeholder,
});

export const userSelect = (customId: string, placeholder: string): APIUserSelectComponent => ({
  type: ComponentType.UserSelect,
  custom_id: customId,
  placeholder,
});

export const stringSelect = (
  customId: string,
  options: APISelectMenuOption[],
  rest: Pick<APIStringSelectComponent, "placeholder" | "min_values" | "max_values"> = {},
): APIStringSelectComponent => ({
  type: ComponentType.StringSelect,
  custom_id: customId,
  options,
  ...rest,
});

export const overflowMenu = (
  groups: ReadonlyArray<{ readonly label: string; readonly items: ReadonlyArray<MenuItem> }>,
): APIOverflowMenuComponent => ({
  type: ComponentType.OverflowMenu,
  groups: groups.map(({ label, items }) => ({
    label,
    components: items.map(({ customId, danger, description, emoji, label, url }) => {
      const base = defined({
        type: ComponentType.MenuActionItem as const,
        label,
        description,
        emoji: optionalEmoji(emoji),
      });
      return url === undefined
        ? {
            ...base,
            style: danger ? MenuActionItemStyle.Danger : MenuActionItemStyle.Default,
            custom_id: customId ?? label,
          }
        : { ...base, style: MenuActionItemStyle.Link, url };
    }),
  })),
});

export const collapsible = (items: ReadonlyArray<CollapsibleItem>): APICollapsibleComponent => ({
  type: ComponentType.Collapsible,
  items: items.map(({ children, description, expanded, label }) =>
    defined({ label, components: children, description, expanded }),
  ),
});

export const fields = (items: ReadonlyArray<{ readonly name: string; readonly value: string }>) =>
  items.map(({ name, value }) => `**${name}**\n${value}`).join("\n\n");

export const relativeTime = (date: Date): string => `<t:${Math.floor(date.getTime() / 1000)}:R>`;

const thumbnailOf = (url: string): APIThumbnailComponent => ({
  type: ComponentType.Thumbnail,
  media: { url },
});

export const panel = (options: PanelOptions): APIContainerComponent => {
  const { children = [], divider = true, footer, image, menu, rows = [], thumbnail, timestamp } = options;
  const accessory = menu ?? (thumbnail === undefined ? undefined : thumbnailOf(thumbnail));
  const header = [options.title ? `## ${options.title}` : "", options.description ?? ""]
    .filter((part) => part !== "")
    .join("\n\n");
  const closing = [footer ? `-# ${footer}` : "", timestamp ? relativeTime(new Date()) : ""]
    .filter((part) => part !== "")
    .join(" • ");

  return {
    type: ComponentType.Container,
    accent_color: options.color ?? COLORS.brand,
    components: [
      ...(header === ""
        ? []
        : accessory === undefined
          ? [text(header)]
          : [{ type: ComponentType.Section as const, components: [text(header)], accessory }]),
      ...children,
      ...(image === undefined
        ? []
        : [{ type: ComponentType.MediaGallery as const, items: [{ media: { url: image } }] }]),
      ...rows,
      ...(closing !== "" && divider
        ? [{ type: ComponentType.Separator as const, divider: true, spacing: SeparatorSpacingSize.Small }]
        : []),
      ...(closing === "" ? [] : [text(closing)]),
    ],
  };
};

export const v2 = (
  panels: APIContainerComponent | ReadonlyArray<APIContainerComponent>,
  options: { readonly ephemeral?: boolean } = {},
): MessageBody => ({
  components: Array.isArray(panels) ? [...panels] : [panels as APIContainerComponent],
  flags: options.ephemeral
    ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
    : MessageFlags.IsComponentsV2,
  allowed_mentions: { parse: [] },
});

export const notice = (description: string, tone: Tone = "info"): MessageBody =>
  v2(panel({ description, color: COLORS[tone] }), { ephemeral: true });
