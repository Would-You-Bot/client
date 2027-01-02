import { type APIEmbed, type APIMessage, MessageFlags } from "discord-api-types/v10";
import { COLORS } from "../../constants/colors.ts";
import type { CardFormat, GameCardContent } from "../../types/game-card.ts";
import type { OutgoingMessage } from "../../types/message.ts";
import { panel, v2 } from "../../utils/components.ts";
import { defined } from "../../utils/defined.ts";
import { isV2 } from "../../utils/interactions.ts";

const SEPARATOR = / \| /g;
const MARKDOWN = /[\\_*~`|]/g;

const PICTURE_NAME = "game.jpg";

export interface RenderOptions {
  readonly format?: CardFormat;
  readonly ephemeral?: boolean;
}

const footerText = (text: string): string => text.replace(SEPARATOR, " • ").replace(MARKDOWN, "\\$&");

export const formatOf = (message: APIMessage): CardFormat => (isV2(message) ? "v2" : "embed");

export class GameCard {
  readonly content: GameCardContent;

  constructor(content: GameCardContent) {
    this.content = content;
  }

  get #image(): string | undefined {
    return this.content.picture === undefined ? this.content.image : `attachment://${PICTURE_NAME}`;
  }

  get #embed(): APIEmbed {
    const { color = COLORS.brand, description, footer, timestamp, title } = this.content;
    const image = this.#image;
    return defined({
      color,
      title,
      description,
      image: image === undefined ? undefined : { url: image },
      footer: footer && defined({ text: footer.text, icon_url: footer.icon }),
      timestamp: timestamp ? new Date().toISOString() : undefined,
    });
  }

  toMessage({ ephemeral = false, format = "embed" }: RenderOptions = {}): OutgoingMessage {
    const { card, color, description, footer, picture, rows = [], timestamp, title } = this.content;
    const body =
      format === "v2"
        ? v2(
            panel({
              title: title ?? card?.title,
              thumbnail: card?.thumbnail,
              description,
              color,
              rows,
              image: this.#image,
              footer: footer && footerText(footer.text),
              timestamp,
            }),
            { ephemeral },
          )
        : {
            embeds: [this.#embed],
            components: [...rows],
            allowed_mentions: { parse: [] },
            ...(ephemeral ? { flags: MessageFlags.Ephemeral } : {}),
          };
    return picture === undefined
      ? body
      : { ...body, files: [{ name: PICTURE_NAME, data: picture, contentType: "image/jpeg" }] };
  }

  toUpdateOf(message: APIMessage): OutgoingMessage {
    return this.toMessage({ format: formatOf(message) });
  }
}
