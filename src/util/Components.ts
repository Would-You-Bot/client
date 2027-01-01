import {
  ActionRowBuilder,
  ButtonBuilder,
  CollapsibleBuilder,
  CollapsibleItemBuilder,
  ContainerBuilder,
  FileBuilder,
  MediaGalleryBuilder,
  type MessageActionRowComponentBuilder,
  MenuActionItemBuilder,
  MenuActionItemStyle,
  MessageFlags,
  OverflowMenuBuilder,
  OverflowMenuGroupBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from "discord.js";

export type Row = ActionRowBuilder<MessageActionRowComponentBuilder>;

export type CardChild =
  | TextDisplayBuilder
  | SeparatorBuilder
  | SectionBuilder
  | MediaGalleryBuilder
  | FileBuilder
  | CollapsibleBuilder
  | Row;

export type CollapsibleChild =
  | TextDisplayBuilder
  | SeparatorBuilder
  | SectionBuilder
  | MediaGalleryBuilder
  | FileBuilder
  | Row;

export interface CollapsibleItemOptions {
  label: string;
  description?: string;
  expanded?: boolean;
  children: CollapsibleChild[];
}

export interface MenuItemOptions {
  label: string;
  customId?: string;
  url?: string;
  description?: string;
  emoji?: string;
  danger?: boolean;
  disabled?: boolean;
}

export interface MenuGroupOptions {
  label?: string;
  items: MenuItemOptions[];
}

export const Colors = {
  brand: 0x0598f6,
  info: 0x0091ff,
  success: 0x57f287,
  danger: 0xf00505,
  red: 0xf00605,
  warning: 0xfecc00,
  neutral: 0x2b2d31,
  purple: 0x9b59b6,
  pink: 0xff3366,
  white: 0xffffff,
} as const;

export type Tone = keyof typeof Colors;

export interface PanelOptions {
  title?: string;
  description?: string;
  color?: number;
  footer?: string;
  footerSeparator?: boolean;
  image?: string;
  thumbnail?: string;
  headerAccessory?: ButtonBuilder | OverflowMenuBuilder | ThumbnailBuilder;
  rows?: Row[];
  children?: CardChild[];
  timestamp?: boolean;
}

export interface PageData {
  title?: string;
  description?: string;
  color?: number;
  image?: string;
}

export function text(content: string) {
  return new TextDisplayBuilder().setContent(content);
}

export function separator() {
  return new SeparatorBuilder()
    .setDivider(true)
    .setSpacing(SeparatorSpacingSize.Small);
}

export function thumbnail(url: string) {
  return new ThumbnailBuilder().setURL(url);
}

export function media(url: string) {
  return new MediaGalleryBuilder().addItems({ media: { url } });
}

export function fields(items: { name: string; value: string }[]) {
  return items.map(({ name, value }) => `**${name}**\n${value}`).join("\n\n");
}

export function actionRow(...components: MessageActionRowComponentBuilder[]): Row {
  return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
    ...components,
  );
}

function emojiValue(emoji: string) {
  return /^\d{15,}$/.test(emoji) ? { id: emoji } : { name: emoji };
}

export function menuItem(item: MenuItemOptions) {
  const builder = new MenuActionItemBuilder().setLabel(item.label);
  if (item.url) {
    builder.setStyle(MenuActionItemStyle.Link).setURL(item.url);
  } else {
    builder.setStyle(
      item.danger ? MenuActionItemStyle.Danger : MenuActionItemStyle.Default,
    );
    if (item.customId) builder.setCustomId(item.customId);
  }
  if (item.description) builder.setDescription(item.description);
  if (item.emoji) builder.setEmoji(emojiValue(item.emoji));
  if (item.disabled) builder.setDisabled(true);
  return builder;
}

export function overflowMenu(groups: MenuGroupOptions[]) {
  const builder = new OverflowMenuBuilder();
  for (const group of groups) {
    const groupBuilder = new OverflowMenuGroupBuilder();
    if (group.label) groupBuilder.setLabel(group.label);
    groupBuilder.addComponents(...group.items.map(menuItem));
    builder.addGroups(groupBuilder);
  }
  return builder;
}

function addCollapsibleChild(item: CollapsibleItemBuilder, child: CollapsibleChild) {
  if (child instanceof TextDisplayBuilder) {
    item.addTextDisplayComponents(child);
  } else if (child instanceof SeparatorBuilder) {
    item.addSeparatorComponents(child);
  } else if (child instanceof SectionBuilder) {
    item.addSectionComponents(child);
  } else if (child instanceof MediaGalleryBuilder) {
    item.addMediaGalleryComponents(child);
  } else if (child instanceof FileBuilder) {
    item.addFileComponents(child);
  } else {
    item.addActionRowComponents(child);
  }
  return item;
}

export function collapsibleItem(options: CollapsibleItemOptions) {
  const item = new CollapsibleItemBuilder().setLabel(options.label);
  if (options.description) item.setDescription(options.description);
  if (options.expanded !== undefined) item.setExpanded(options.expanded);
  for (const child of options.children) addCollapsibleChild(item, child);
  return item;
}

export function collapsible(items: CollapsibleItemOptions[]) {
  const builder = new CollapsibleBuilder();
  builder.addItems(...items.map(collapsibleItem));
  return builder;
}

function addChild(container: ContainerBuilder, child: CardChild) {
  if (child instanceof TextDisplayBuilder) {
    container.addTextDisplayComponents(child);
  } else if (child instanceof SeparatorBuilder) {
    container.addSeparatorComponents(child);
  } else if (child instanceof SectionBuilder) {
    container.addSectionComponents(child);
  } else if (child instanceof MediaGalleryBuilder) {
    container.addMediaGalleryComponents(child);
  } else if (child instanceof FileBuilder) {
    container.addFileComponents(child);
  } else if (child instanceof CollapsibleBuilder) {
    container.addCollapsibleComponents(child);
  } else {
    container.addActionRowComponents(child);
  }
  return container;
}

export function panel(options: PanelOptions) {
  const {
    title,
    description,
    color = Colors.brand,
    footer,
    footerSeparator = true,
    image,
    thumbnail: thumbnailUrl,
    headerAccessory,
    rows = [],
    children = [],
    timestamp = false,
  } = options;

  const container = new ContainerBuilder().setAccentColor(color);
  const header = [title ? `## ${title}` : "", description ?? ""]
    .filter(Boolean)
    .join("\n\n");

  if (header) {
    if (thumbnailUrl || headerAccessory) {
      const section = new SectionBuilder().addTextDisplayComponents(text(header));
      if (thumbnailUrl) {
        section.setThumbnailAccessory(thumbnail(thumbnailUrl));
      } else if (headerAccessory instanceof OverflowMenuBuilder) {
        section.setOverflowMenuAccessory(headerAccessory);
      } else if (headerAccessory instanceof ThumbnailBuilder) {
        section.setThumbnailAccessory(headerAccessory);
      } else if (headerAccessory) {
        section.setButtonAccessory(headerAccessory);
      }
      container.addSectionComponents(section);
    } else {
      container.addTextDisplayComponents(text(header));
    }
  }

  for (const child of children) {
    addChild(container, child);
  }

  if (image) {
    container.addMediaGalleryComponents(media(image));
  }

  if (rows.length) {
    container.addActionRowComponents(...rows);
  }

  if (footer || timestamp) {
    if (footerSeparator) container.addSeparatorComponents(separator());
    const parts = [
      footer ? `-# ${footer}` : "",
      timestamp ? `<t:${Math.floor(Date.now() / 1000)}:R>` : "",
    ].filter(Boolean);
    container.addTextDisplayComponents(text(parts.join(" • ")));
  }

  return container;
}

export function notice(
  message: string,
  tone: Tone = "info",
  options: Omit<PanelOptions, "description" | "color"> = {},
) {
  return panel({ ...options, description: message, color: Colors[tone] });
}

export function pageCard(
  page: PageData,
  index: number,
  total: number,
  rows: Row[] = [],
) {
  return panel({
    title: page.title,
    description:
      page.description ?? (page.image ? undefined : "No entries found."),
    color: page.color ?? Colors.brand,
    image: page.image,
    footer: `Would You • Page ${index + 1} / ${total}`,
    rows,
  });
}

export function v2(
  component: ContainerBuilder | ContainerBuilder[],
  ephemeral = false,
) {
  return {
    components: Array.isArray(component) ? component : [component],
    flags: ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
  };
}

function componentData(component: unknown): any {
  return typeof (component as any)?.toJSON === "function"
    ? (component as any).toJSON()
    : component;
}

export function lockCards(components: readonly unknown[], keepRows = 0) {
  const cards: ContainerBuilder[] = [];
  for (const component of components) {
    const data: any = componentData(component);
    if (data?.type !== 17) continue;
    let kept = 0;
    const children = (data.components ?? []).filter((child: any) => {
      if (child.type !== 1) return true;
      if (kept < keepRows) {
        kept += 1;
        return true;
      }
      return false;
    });
    if (children.length) {
      cards.push(new ContainerBuilder({ ...data, components: children }));
    }
  }
  return cards;
}

export function lockedV2(
  components: readonly unknown[],
  keepRows = 0,
  fallback = "This message is no longer active.",
) {
  const cards = lockCards(components, keepRows);
  const isV2Message = components.some(
    (component) => componentData(component)?.type === 17,
  );
  if (!cards.length && !isV2Message) {
    return {
      components: components.slice(0, Math.max(0, keepRows)),
    };
  }
  return v2(cards.length ? cards : notice(fallback, "neutral"));
}
