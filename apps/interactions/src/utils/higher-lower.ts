import { playableHigherLowerItems } from "@would-you/content";
import type { HigherLowerItem } from "@would-you/domain";
import { Array, Effect, Random } from "effect";

export const pickItem = (usedIds: ReadonlyArray<string>): Effect.Effect<HigherLowerItem | null> => {
  const used = new Set(usedIds);
  const available = playableHigherLowerItems.filter(({ id }) => !used.has(id));
  return Array.isReadonlyArrayNonEmpty(available) ? Random.choice(available) : Effect.succeed(null);
};

export const isCorrectGuess = (guess: "higher" | "lower", previous: number, current: number): boolean =>
  guess === "higher" ? current >= previous : current <= previous;
