import type { Guild } from "@would-you/domain";
import type { CardFormat } from "../types/game-card.ts";

export const cardFormat = (guild: Guild | null): CardFormat =>
  guild?.messageStyle === "card" ? "v2" : "embed";
