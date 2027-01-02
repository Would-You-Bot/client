import type { ReactionCounts } from "@would-you/domain";
import type { APIReaction } from "discord-api-types/v10";
import { FIRST_OPTION_REACTIONS, SECOND_OPTION_REACTIONS } from "../constants/stats.ts";

type Reaction = Pick<APIReaction, "count" | "me" | "emoji">;

const sumOf = (reactions: ReadonlyArray<Reaction>): number =>
  reactions.reduce((total, { count, me }) => total + count - (me ? 1 : 0), 0);

const among = (reactions: ReadonlyArray<Reaction>, emojis: ReadonlySet<string>) =>
  sumOf(reactions.filter(({ emoji }) => emojis.has(emoji.name ?? "")));

export const reactionCounts = (reactions: ReadonlyArray<Reaction> = []): ReactionCounts => ({
  one: among(reactions, FIRST_OPTION_REACTIONS),
  two: among(reactions, SECOND_OPTION_REACTIONS),
  total: sumOf(reactions),
});
