import { findHigherLowerItem } from "@would-you/content";
import type { HigherLowerGame, HigherLowerItem } from "@would-you/domain";
import { ButtonStyle } from "discord-api-types/v10";
import { Effect } from "effect";
import { COLORS } from "../constants/colors.ts";
import { EMOJIS } from "../constants/emojis.ts";
import { NO_LINK_URL } from "../constants/links.ts";
import { HigherLowerImages } from "../services/higher-lower-images.ts";
import type { AnyContext } from "../types/handler.ts";
import type { OutgoingMessage } from "../types/message.ts";
import { button, row } from "../utils/components.ts";
import { gameMessage } from "../utils/game-message.ts";
import { promoButton } from "./promo.ts";

const IMAGE_NAME = "game.png";

interface Round {
  readonly previous: HigherLowerItem;
  readonly current: HigherLowerItem;
}

export const roundOf = ({ currentItemId, previousItemIds }: HigherLowerGame): Round | null => {
  const previous = findHigherLowerItem(previousItemIds.at(-1) ?? "");
  const current = findHigherLowerItem(currentItemId);
  return previous === undefined || current === undefined ? null : { previous, current };
};

export const introMessage = ({ t, user }: AnyContext) =>
  gameMessage({
    title: t("HigherLower.initial.title"),
    description: t("HigherLower.initial.description"),
    footer: { text: `Requested by ${user.username}` },
  });

const withImage = (message: OutgoingMessage, data: Buffer): OutgoingMessage => ({
  ...message,
  files: [{ name: IMAGE_NAME, data, contentType: "image/png" }],
});

export const roundMessage = Effect.fn("higherLower.roundMessage")(function* (
  { t, user }: AnyContext,
  gameId: string,
  score: number,
  { current, previous }: Round,
  format: "embed" | "v2",
) {
  const image = yield* (yield* HigherLowerImages).round(previous, current, score);
  const message = gameMessage(
    {
      color: COLORS.brand,
      description: t("HigherLower.description", {
        keyword: current.keyword,
        history: previous.keyword,
        source: current.link || NO_LINK_URL,
        source2: previous.link || NO_LINK_URL,
      }),
      image: `attachment://${IMAGE_NAME}`,
      footer: { text: `${user.username} | Game ID: ${gameId}` },
      timestamp: true,
      rows: [
        row(
          button(`higher_${gameId}`, "Higher", ButtonStyle.Success),
          button(`lower_${gameId}`, "Lower", ButtonStyle.Danger),
        ),
      ],
    },
    format,
  );
  return withImage(message, image);
});

export const lossMessage = Effect.fn("higherLower.lossMessage")(function* (
  { guild, premium, t, user }: AnyContext,
  { id, score }: HigherLowerGame,
  format: "embed" | "v2",
) {
  const image = yield* (yield* HigherLowerImages).loss(score);
  const promo = yield* promoButton(premium);
  const message = gameMessage(
    {
      color: COLORS.danger,
      title: t("HigherLower.game.title"),
      description: t("HigherLower.game.description", { score }),
      image: `attachment://${IMAGE_NAME}`,
      footer: { text: `${user.username} | Game ID: ${id}` },
      timestamp: true,
      rows: [
        row(
          ...promo,
          button("higherlower", "Try Again", ButtonStyle.Primary, {
            emoji: EMOJIS.replay,
            disabled: guild !== null && !guild.replayEnabled,
          }),
        ),
      ],
    },
    format,
  );
  return withImage(message, image);
});
