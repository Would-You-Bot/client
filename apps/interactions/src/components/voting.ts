import type { Translator } from "@would-you/content";
import { QuestionMessages, Votes } from "@would-you/database";
import { MIN_SHARED_VOTES, type VoteOption } from "@would-you/domain";
import { MessageFlags } from "discord-api-types/v10";
import { Effect } from "effect";
import { formatOf } from "../cards/games/game-card.ts";
import { resultsCard, voteLabels, votePercentages } from "../cards/games/results-card.ts";
import { Discord } from "../services/discord.ts";
import type { ComponentHandler } from "../types/handler.ts";
import type { MessageBody } from "../types/message.ts";
import { selectedValues } from "../utils/interactions.ts";
import { enableResults } from "../utils/old-messages.ts";
import { deferUpdate, reply, replyNotice, update } from "../utils/replies.ts";
import { parseResultRequest } from "../utils/result-request.ts";

const results: ComponentHandler = {
  id: "result_",
  prefix: true,
  access: "anyone",
  run: Effect.fn("components.results")(function* ({ interaction, t }, argument) {
    const request = parseResultRequest(argument, selectedValues(interaction)[0]);
    if (request === null) return deferUpdate();
    const card = yield* resultsCard(t, request.voteId, request.view, request.page);
    if (card === null) return replyNotice(t("Voting.VotingResultsError"), "danger");
    return request.opens
      ? reply(card.toMessage({ ephemeral: true, format: formatOf(interaction.message) }))
      : update(card.toUpdateOf(interaction.message));
  }),
};

const samePickLine = Effect.fn("voting.samePick")(
  function* (t: Translator, voteId: string, option: VoteOption) {
    const counts = yield* (yield* QuestionMessages).sharedVotes(voteId);
    const count = counts.one + counts.two;
    if (count < MIN_SHARED_VOTES) return [];
    const [one, two] = votePercentages(counts);
    return [t("Voting.Results.samePick", { percent: option === "one" ? one : two, count })];
  },
  Effect.catch((error) =>
    Effect.logWarning("The votes of all servers could not be read", error).pipe(Effect.as<string[]>([])),
  ),
);

const voting: ComponentHandler = {
  id: "voting_",
  prefix: true,
  access: "anyone",
  run: Effect.fn("components.voting")(function* ({ interaction, t, user }, argument) {
    const [voteId = "", , choice] = argument.split("_");
    const votes = yield* Votes;
    const vote = yield* votes.find(voteId);
    if (vote === null) return replyNotice(t("Voting.VotingResultsError"), "danger");

    const option = choice === "0" ? "one" : "two";
    const counts = yield* votes.cast(voteId, user.id, option);
    const [first, second] = voteLabels(t, vote.type);
    const [percentOne, percentTwo] = votePercentages(counts);
    const confirmation: MessageBody = {
      content: [
        t("Voting.Results.youVoted", { option: choice === "0" ? first : second }),
        `**${first}:** ${counts.one} (${percentOne}%)`,
        `**${second}:** ${counts.two} (${percentTwo}%)`,
        ...(yield* samePickLine(t, voteId, option)),
      ].join("\n"),
      flags: MessageFlags.Ephemeral,
    };
    const enabled = enableResults(interaction.message);
    return enabled === null
      ? reply(confirmation)
      : update(
          enabled,
          Effect.flatMap(Discord, ({ followUp }) => followUp(interaction, confirmation)),
        );
  }),
};

export const votingComponents: ReadonlyArray<ComponentHandler> = [results, voting];
