import type { Translator } from "@would-you/content";
import { Votes } from "@would-you/database";
import type { Vote, VoteCounts } from "@would-you/domain";
import { ButtonStyle } from "discord-api-types/v10";
import { Effect } from "effect";
import { COLORS } from "../constants/colors.ts";
import type { GameCard } from "../types/game-card.ts";
import type { ResultView } from "../types/result-request.ts";
import { button, row, stringSelect } from "../utils/components.ts";
import { clampPage, isAtEdge, PAGE_ACTIONS, PAGE_EMOJIS } from "../utils/paging.ts";
import { voteChartUrl } from "../utils/vote-chart.ts";

const PAGE_SIZE = 10;
const MAX_QUESTION_LENGTH = 280;

const truncate = (value: string) => {
  const cleaned = value.replace(/\s+/g, " ").trim();
  return cleaned.length > MAX_QUESTION_LENGTH ? `${cleaned.slice(0, MAX_QUESTION_LENGTH - 1)}…` : cleaned;
};

export const voteLabels = (t: Translator, type: Vote["type"]): readonly [string, string] =>
  type === "neverhaveiever"
    ? [t("Voting.Results.have"), t("Voting.Results.haveNot")]
    : [t("Voting.Results.option1"), t("Voting.Results.option2")];

export const votePercentages = ({ one, two }: VoteCounts): readonly [number, number] => {
  const total = one + two;
  if (total === 0) return [0, 0];
  const first = Math.round((one / total) * 100);
  return [first, 100 - first];
};

const overview = (t: Translator, vote: Vote, counts: VoteCounts): GameCard => {
  const labels = voteLabels(t, vote.type);
  const [percentOne, percentTwo] = votePercentages(counts);
  const total = counts.one + counts.two;
  const word = (count: number) => t(count === 1 ? "Voting.Results.vote" : "Voting.Results.votes");
  const lines =
    total === 0
      ? [t("Voting.Results.noVotes")]
      : [
          `**${labels[0]}:** ${counts.one} ${word(counts.one)} (${percentOne}%)`,
          `**${labels[1]}:** ${counts.two} ${word(counts.two)} (${percentTwo}%)`,
        ];
  return {
    description: [...(vote.question === null ? [] : [`> ${truncate(vote.question)}`, ""]), ...lines].join(
      "\n",
    ),
    ...(total === 0 ? {} : { image: voteChartUrl(labels, counts) }),
    footer: { text: t("Voting.Results.totalVotes", { count: total }) },
  };
};

export const resultsCard = Effect.fn("resultsCard")(function* (
  t: Translator,
  voteId: string,
  view: ResultView,
  page: number,
) {
  const votes = yield* Votes;
  const vote = yield* votes.find(voteId);
  if (vote === null) return null;
  const counts = yield* votes.counts(voteId);
  const labels = voteLabels(t, vote.type);
  const isOverview = view === "overview";
  const voteCount = view === "op_one" ? counts.one : counts.two;
  const pageCount = isOverview ? 1 : Math.max(1, Math.ceil(voteCount / PAGE_SIZE));
  const index = clampPage(page, pageCount);

  const select = stringSelect(
    `result_select_${voteId}`,
    [
      {
        label: `${t("Voting.Results.overview")} (${counts.one + counts.two})`,
        value: "overview",
        default: isOverview,
      },
      { label: `${labels[0]} (${counts.one})`, value: "op_one", default: view === "op_one" },
      { label: `${labels[1]} (${counts.two})`, value: "op_two", default: view === "op_two" },
    ],
    { placeholder: t("Voting.Results.selectPlaceholder") },
  );
  const navigation =
    pageCount === 1
      ? []
      : PAGE_ACTIONS.map((action) =>
          button(
            `result_nav_${action}_${voteId}_${view}_${index}`,
            t(`Voting.Results.${action}`),
            ButtonStyle.Secondary,
            { emoji: PAGE_EMOJIS[action], disabled: isAtEdge(action, index, pageCount) },
          ),
        );
  const rows = [
    row(select),
    row(
      button(
        `result_refresh_${voteId}_${view}_${index}`,
        t("Voting.Results.refresh"),
        ButtonStyle.Secondary,
        {
          emoji: "🔄",
        },
      ),
      ...navigation,
    ),
  ];

  if (isOverview)
    return { title: t("Voting.Results.title"), ...overview(t, vote, counts), rows } satisfies GameCard;

  const voters = yield* votes.voters(voteId, view === "op_one" ? "one" : "two", {
    limit: PAGE_SIZE,
    offset: index * PAGE_SIZE,
  });
  return {
    title: `${view === "op_one" ? labels[0] : labels[1]} (${voteCount})`,
    color: view === "op_one" ? COLORS.brand : COLORS.red,
    description:
      voters.length === 0
        ? t("Voting.Results.noVoters")
        : voters
            .map(
              ({ userId, votePrivacy }, offset) =>
                `${index * PAGE_SIZE + offset + 1}. ${votePrivacy ? t("Voting.Results.anonymous") : `<@${userId}> (${userId})`}`,
            )
            .join("\n"),
    footer: { text: t("Voting.Results.page", { current: index + 1, total: pageCount }) },
    rows,
  } satisfies GameCard;
});
