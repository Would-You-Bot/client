import { Clock, Effect } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { AppConfig } from "../config/app-config.ts";
import { DSCBOT_VOTES_PATH, TOPGG_SIGNATURE_HEADER, TOPGG_VOTES_PATH } from "../constants/votes.ts";
import { VoteLogs } from "../services/vote-logs.ts";
import type { BotListVote } from "../types/bot-list-vote.ts";
import { matchesSecret } from "../utils/authorization.ts";
import { parseDscbotVote, parseLegacyTopggVote, parseSignedTopggVote } from "../utils/bot-list-votes.ts";
import { isSignedByTopgg } from "../utils/topgg-signature.ts";

const empty = (status: number) => HttpServerResponse.empty({ status });

export const VoteRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const { dscbotAuth, topggAuth, topggWebhookSecret } = yield* AppConfig;
    const votes = yield* VoteLogs;

    const record = (vote: BotListVote | null) =>
      vote === null ? Effect.succeed(empty(400)) : votes.record(vote).pipe(Effect.as(empty(204)));

    yield* router.add(
      "POST",
      TOPGG_VOTES_PATH,
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        const body = yield* request.text;
        const header = request.headers[TOPGG_SIGNATURE_HEADER];
        if (header === undefined) {
          return matchesSecret(request.headers.authorization, topggAuth)
            ? yield* record(parseLegacyTopggVote(body))
            : empty(401);
        }
        const now = yield* Clock.currentTimeMillis;
        return topggWebhookSecret !== null &&
          isSignedByTopgg({ header, body, secret: topggWebhookSecret, now })
          ? yield* record(parseSignedTopggVote(body))
          : empty(401);
      }),
    );

    yield* router.add(
      "POST",
      DSCBOT_VOTES_PATH,
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        return matchesSecret(request.headers.authorization, dscbotAuth)
          ? yield* record(parseDscbotVote(yield* request.text))
          : empty(401);
      }),
    );
  }),
);
