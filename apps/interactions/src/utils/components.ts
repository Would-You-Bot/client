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
  ButtonStyle,
  ChannelType,
  ComponentType,
  MenuActionItemStyle,
  MessageFlags,
  SeparatorSpacingSize,
} from "discord-api-types/v10";
import { COLORS, type Tone } from "../constants/colors.ts";
import type { MessageBody, PanelChild } from "../types/message.ts";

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
  readonly title?: string;
  readonly description?: string;
  readonly color?: number;
  readonly menu?: APIOverflowMenuComponent;
  readonly children?: ReadonlyArray<PanelChild>;
  readonly image?: string | undefined;
  readonly rows?: ReadonlyArray<Row>;
  readonly footer?: string | undefined;
  readonly timestamp?: boolean | undefined;
  readonly divider?: boolean;
}

const emojiOf = (emoji: string): APIMessageComponentEmoji =>
  /^\d{15,}$/.test(emoji) ? { id: emoji } : { name: emoji };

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
  options: { readonly emoji?: string; readonly disabled?: boolean } = {},
): APIButtonComponent => ({
  type: ComponentType.Button,
  custom_id: customId,
  label,
  style,
  ...(options.emoji === undefined ? {} : { emoji: emojiOf(options.emoji) }),
  ...(options.disabled ? { disabled: true } : {}),
});

export const emojiButton = (customId: string, emoji: string, style: ButtonTone): APIButtonComponent => ({
  type: ComponentType.Button,
  custom_id: customId,
  style,
  emoji: emojiOf(emoji),
});

export const linkButton = (label: string, url: string, emoji?: string): APIButtonComponent => ({
  type: ComponentType.Button,
  style: ButtonStyle.Link,
  label,
  url,
  ...(emoji === undefined ? {} : { emoji: emojiOf(emoji) }),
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
      const base = {
        type: ComponentType.MenuActionItem as const,
        label,
        ...(description === undefined ? {} : { description }),
        ...(emoji === undefined ? {} : { emoji: emojiOf(emoji) }),
      };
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
  items: items.map(({ children, description, expanded, label }) => ({
    label,
    components: children,
    ...(description === undefined ? {} : { description }),
    ...(expanded === undefined ? {} : { expanded }),
  })),
});

export const fields = (items: ReadonlyArray<{ readonly name: string; readonly value: string }>) =>
  items.map(({ name, value }) => `**${name}**\n${value}`).join("\n\n");

export const relativeTime = (date: Date): string => `<t:${Math.floor(date.getTime() / 1000)}:R>`;

export const panel = (options: PanelOptions): APIContainerComponent => {
  const { children = [], divider = true, footer, image, menu, rows = [], timestamp } = options;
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
        : menu === undefined
          ? [text(header)]
          : [{ type: ComponentType.Section as const, components: [text(header)], accessory: menu }]),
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
