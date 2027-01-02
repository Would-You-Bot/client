import type { StatColumn } from "@would-you/database";
import { GAMES, type Game } from "@would-you/domain";
import { Schema } from "effect";

export interface Usage {
  readonly game: Game;
  readonly stat: StatColumn;
}

const isGame = Schema.is(Schema.Literals(GAMES));

export const commandUsage = (name: string): Usage | null => {
  const game = name === "whatwouldyoudo" ? "wwyd" : name;
  return isGame(game) ? { game, stat: "commandUses" } : null;
};

export const componentUsage = (customId: string): Usage | null => {
  if (isGame(customId)) return { game: customId, stat: "replayUses" };
  const [prefix, , type, choice] = customId.split("_");
  return prefix === "voting" && isGame(type)
    ? { game: type, stat: choice === "0" ? "yesVotes" : "noVotes" }
    : null;
};
