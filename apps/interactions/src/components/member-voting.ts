import { MemberVotes, Users, Votes } from "@would-you/database";
import { MessageFlags } from "discord-api-types/v10";
import { Effect } from "effect";
import { MAX_CONFIRMATION_NAMES, MEMBER_VOTE_ID } from "../constants/member-votes.ts";
import type { ComponentHandler } from "../types/handler.ts";
import { confirmVote } from "../utils/confirm-vote.ts";
import { standingLines } from "../utils/member-standings.ts";
import { replyNotice } from "../utils/replies.ts";
import { voteTarget } from "../utils/vote-target.ts";

export const memberVoting: ComponentHandler = {
  id: MEMBER_VOTE_ID,
  prefix: true,
  access: "anyone",
  run: Effect.fn("components.memberVoting")(function* ({ guild, interaction, t, user }, voteId) {
    const vote = yield* (yield* Votes).find(voteId);
    if (vote === null) return replyNotice(t("Voting.VotingResultsError"), "danger");
    const target = voteTarget(interaction, guild !== null);
    if (target === null) return replyNotice(t("Voting.Member.unavailable"), "warning");
    const hidden = (yield* (yield* Users).find(target.id))?.votePrivacy ?? false;
    if (hidden) return replyNotice(t("Voting.Member.private"), "warning");

    const memberVotes = yield* MemberVotes;
    yield* memberVotes.cast({ voteId, userId: user.id, targetId: target.id });
    const standings = yield* memberVotes.standings(voteId, MAX_CONFIRMATION_NAMES);
    const voted = t("Voting.Member.youVoted", { user: `<@${target.id}>` });
    return confirmVote(interaction, {
      content: [voted, "", ...standingLines(t, standings)].join("\n"),
      flags: MessageFlags.Ephemeral,
      allowed_mentions: { parse: [] },
    });
  }),
};
