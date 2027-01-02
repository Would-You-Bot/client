import { findHigherLowerItem } from "@would-you/content";
import type { HigherLowerGame } from "@would-you/domain";
import { ButtonStyle } from "discord-api-types/v10";
import { Effect } from "effect";
import { COLORS } from "../../constants/colors.ts";
import { NO_LINK_URL } from "../../constants/links.ts";
import { HigherLowerImages } from "../../services/higher-lower-images.ts";
import type { GameCardContent } from "../../types/game-card.ts";
import type { AnyContext } from "../../types/handler.ts";
import type { HigherLowerRound } from "../../types/higher-lower.ts";
import { button, row } from "../../utils/components.ts";
import { replayButton } from "../../utils/replay-button.ts";
import { promoButton } from "../promo.ts";
import { GameCard } from "./game-card.ts";

export const roundOf = ({
  currentItemId,
  previousItemIds,
}: Pick<HigherLowerGame, "currentItemId" | "previousItemIds">): HigherLowerRound | null => {
  const previous = findHigherLowerItem(previousItemIds.at(-1) ?? "");
  const current = findHigherLowerItem(currentItemId);
  return previous === undefined || current === undefined ? null : { previous, current };
};

class HigherLowerCard extends GameCard {
  constructor({ user }: AnyContext, gameId: string, content: GameCardContent) {
    super({ footer: { text: `${user.username} | Game ID: ${gameId}` }, timestamp: true, ...content });
  }
}

export class IntroCard extends GameCard {
  constructor({ t, user }: AnyContext) {
    super({
      title: t("HigherLower.initial.title"),
      description: t("HigherLower.initial.description"),
      footer: { text: `Requested by ${user.username}` },
    });
  }
}

export const roundCard = Effect.fn("higherLower.roundCard")(function* (
  context: AnyContext,
  gameId: string,
  score: number,
  round: HigherLowerRound,
) {
  const { current, previous } = round;
  return new HigherLowerCard(context, gameId, {
    card: { title: "Higher or Lower" },
    description: context.t("HigherLower.description", {
      keyword: current.keyword,
      history: previous.keyword,
      source: current.link || NO_LINK_URL,
      source2: previous.link || NO_LINK_URL,
    }),
    picture: yield* (yield* HigherLowerImages).render({ ...round, score, revealed: false }),
    rows: [
      row(
        button(`higher_${gameId}`, "Higher", ButtonStyle.Success),
        button(`lower_${gameId}`, "Lower", ButtonStyle.Danger),
      ),
    ],
  });
});

export const lossCard = Effect.fn("higherLower.lossCard")(function* (
  context: AnyContext,
  game: HigherLowerGame,
) {
  const { guild, premium, t } = context;
  const { id, score } = game;
  const round = roundOf(game);
  const picture =
    round === null
      ? {}
      : { picture: yield* (yield* HigherLowerImages).render({ ...round, score, revealed: true }) };
  return new HigherLowerCard(context, id, {
    color: COLORS.danger,
    title: t("HigherLower.game.title"),
    description: t("HigherLower.game.description", { score }),
    ...picture,
    rows: [row(...(yield* promoButton(premium)), replayButton(guild, "higherlower", "Try Again"))],
  });
});
