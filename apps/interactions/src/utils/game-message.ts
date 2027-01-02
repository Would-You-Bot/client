import type { APIEmbed } from "discord-api-types/v10";
import { COLORS } from "../constants/colors.ts";
import type { GameCard } from "../types/game-card.ts";
import type { MessageBody } from "../types/message.ts";
import { panel, v2 } from "./components.ts";

const embedOf = ({ color, description, footer, image, timestamp, title }: GameCard): APIEmbed => ({
  color: color ?? COLORS.brand,
  ...(title === undefined ? {} : { title }),
  ...(description === undefined ? {} : { description }),
  ...(image === undefined ? {} : { image: { url: image } }),
  ...(footer === undefined
    ? {}
    : { footer: { text: footer.text, ...(footer.icon === undefined ? {} : { icon_url: footer.icon }) } }),
  ...(timestamp ? { timestamp: new Date().toISOString() } : {}),
});

export const gameMessage = (card: GameCard, format: "embed" | "v2" = "embed"): MessageBody =>
  format === "embed"
    ? { embeds: [embedOf(card)], components: [...(card.rows ?? [])], allowed_mentions: { parse: [] } }
    : v2(
        panel({
          ...(card.title === undefined ? {} : { title: card.title }),
          ...(card.description === undefined ? {} : { description: card.description }),
          ...(card.color === undefined ? {} : { color: card.color }),
          ...(card.rows === undefined ? {} : { rows: card.rows }),
          image: card.image,
          footer: card.footer?.text,
          timestamp: card.timestamp,
        }),
      );
