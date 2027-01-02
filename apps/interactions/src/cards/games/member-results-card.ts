import type { Translator } from "@would-you/content";
import { MemberVotes } from "@would-you/database";
import type { Vote } from "@would-you/domain";
import { Effect } from "effect";
import { MAX_RESULT_NAMES } from "../../constants/member-votes.ts";
import { button, row } from "../../utils/components.ts";
import { standingLines } from "../../utils/member-standings.ts";
import { quoteQuestion } from "../../utils/quote-question.ts";
import { GameCard } from "./game-card.ts";

export const memberResultsCard = Effect.fn("memberResultsCard")(function* (t: Translator, vote: Vote) {
  const standings = yield* (yield* MemberVotes).standings(vote.id, MAX_RESULT_NAMES);
  const lines = standings.total === 0 ? [t("Voting.Results.noVotes")] : standingLines(t, standings);
  return new GameCard({
    title: t("Voting.Results.title"),
    description: [...quoteQuestion(vote.question), ...lines].join("\n"),
    footer: { text: t("Voting.Results.totalVotes", { count: standings.total }) },
    rows: [
      row(
        button(`result_refresh_${vote.id}_overview_0`, t("Voting.Results.refresh"), undefined, {
          emoji: "🔄",
        }),
      ),
    ],
  });
});
