import type { Translator } from "@would-you/content";
import type { MemberStandings } from "@would-you/domain";
import { BAR_LENGTH } from "../constants/member-votes.ts";

const bar = (share: number): string => {
  const filled = Math.max(1, Math.round(share * BAR_LENGTH));
  return `\`${"█".repeat(filled)}${"░".repeat(BAR_LENGTH - filled)}\``;
};

export const standingLines = (t: Translator, { leaders, total }: MemberStandings): ReadonlyArray<string> => {
  const amount = (votes: number) =>
    `${votes} ${t(votes === 1 ? "Voting.Results.vote" : "Voting.Results.votes")} (${Math.round((votes / total) * 100)}%)`;
  const others = total - leaders.reduce((sum, { votes }) => sum + votes, 0);
  return [
    ...leaders.map(({ rank, targetId, votePrivacy, votes }) => {
      const name = votePrivacy ? t("Voting.Results.anonymous") : `<@${targetId}>`;
      return `**${rank}.** ${name} • ${amount(votes)}\n${bar(votes / total)}`;
    }),
    ...(others <= 0 ? [] : [`${t("Voting.Member.others")} • ${amount(others)}`]),
  ];
};
