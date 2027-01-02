import { Cooldowns, type DatabaseError } from "@would-you/database";
import { Context, Effect, FiberSet, Layer, Random } from "effect";
import { voteLog } from "../cards/vote-log.ts";
import { AppConfig } from "../config/app-config.ts";
import { REPEATED_VOTE_MS, VOTE_EMOJIS } from "../constants/votes.ts";
import type { BotListVote, Voter } from "../types/bot-list-vote.ts";
import { avatarUrl } from "../utils/images.ts";
import { Discord } from "./discord.ts";
import { LogWebhooks } from "./log-webhooks.ts";

export class VoteLogs extends Context.Service<
  VoteLogs,
  {
    readonly record: (vote: BotListVote) => Effect.Effect<void, DatabaseError>;
  }
>()("@would-you/interactions/services/VoteLogs") {
  static readonly layer = Layer.effect(
    VoteLogs,
    Effect.gen(function* () {
      const { voteLogWebhook } = yield* AppConfig;
      const { call } = yield* Discord;
      const cooldowns = yield* Cooldowns;
      const logs = yield* LogWebhooks;
      const inBackground = yield* FiberSet.makeRuntime<never>();

      const findVoter = (userId: string): Effect.Effect<Voter> =>
        call("voter", (api) => api.users.get(userId)).pipe(
          Effect.map((user) => ({ name: user.username, avatarUrl: avatarUrl(user) })),
          Effect.catch((error) =>
            Effect.logWarning("A voter could not be looked up", error).pipe(
              Effect.as({ name: "Somebody", avatarUrl: null }),
            ),
          ),
        );

      const post = Effect.fn("VoteLogs.post")(function* ({ userId, voter, voteUrl }: BotListVote) {
        const index = yield* Random.nextIntBetween(0, VOTE_EMOJIS.length - 1);
        const emoji = VOTE_EMOJIS[index] ?? VOTE_EMOJIS[0];
        yield* logs.post(voteLogWebhook, voteLog(voter ?? (yield* findVoter(userId)), voteUrl, emoji));
      });

      return VoteLogs.of({
        record: Effect.fn("VoteLogs.record")(function* (vote) {
          const isRepeated =
            vote.key !== null && (yield* cooldowns.start(`vote:${vote.key}`, REPEATED_VOTE_MS)) !== null;
          if (isRepeated) return yield* Effect.logInfo("A repeated vote was ignored");
          inBackground(
            post(vote).pipe(
              Effect.catchCause((cause) => Effect.logError("A vote could not be posted", cause)),
            ),
          );
        }),
      });
    }),
  );
}
