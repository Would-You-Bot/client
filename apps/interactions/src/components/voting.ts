import { Votes } from "@would-you/database";
import { MessageFlags } from "discord-api-types/v10";
import { Effect } from "effect";
import { resultsCard, voteLabels, votePercentages } from "../cards/results.ts";
import { Discord } from "../services/discord.ts";
import type { ComponentHandler } from "../types/handler.ts";
import type { MessageBody } from "../types/message.ts";
import { gameMessage } from "../utils/game-message.ts";
import { isV2, selectedValues } from "../utils/interactions.ts";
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
      ? reply({ ...gameMessage(card), flags: MessageFlags.Ephemeral })
      : update(gameMessage(card, isV2(interaction.message) ? "v2" : "embed"));
  }),
};

const voting: ComponentHandler = {
  id: "voting_",
  prefix: true,
  access: "anyone",
  run: Effect.fn("components.voting")(function* ({ interaction, t, user }, argument) {
    const [voteId = "", , choice] = argument.split("_");
    const votes = yield* Votes;
    const vote = yield* votes.find(voteId);
    if (vote === null) return replyNotice(t("Voting.VotingResultsError"), "danger");

    const counts = yield* votes.cast(voteId, user.id, choice === "0" ? "one" : "two");
    const [first, second] = voteLabels(t, vote.type);
    const [percentOne, percentTwo] = votePercentages(counts);
    const confirmation: MessageBody = {
      content: [
        t("Voting.Results.youVoted", { option: choice === "0" ? first : second }),
        `**${first}:** ${counts.one} (${percentOne}%)`,
        `**${second}:** ${counts.two} (${percentTwo}%)`,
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
