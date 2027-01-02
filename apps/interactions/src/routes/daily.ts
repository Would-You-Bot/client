import { handleWebhook, WebhookReceipts } from "@webhook-sdk/core";
import { QstashReceiver } from "@webhook-sdk/core/qstash";
import { DailyMessageDue } from "@would-you/events";
import { Effect, Option } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { AppConfig } from "../config/app-config.ts";
import { DAILY_ENDPOINT_PATH, DAILY_JOB_PATH, DAILY_RECEIVER_PATH } from "../constants/daily.ts";
import { DailyEndpoint } from "../services/daily-endpoint.ts";
import { DailyMessages } from "../services/daily-messages.ts";
import { hasBearer } from "../utils/authorization.ts";

export const DailyRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const { jobsSecret } = yield* AppConfig;
    const { secret } = yield* DailyEndpoint;
    const daily = yield* DailyMessages;
    const receipts = yield* WebhookReceipts;
    const receiver = yield* Effect.serviceOption(QstashReceiver);

    const handleDue = handleWebhook({
      events: [DailyMessageDue],
      secret,
      source: "daily",
      lease: "2 minutes",
      onEvent: ({ data }) => daily.deliver(data),
    });

    yield* router.add(
      "POST",
      DAILY_ENDPOINT_PATH,
      HttpServerRequest.HttpServerRequest.pipe(
        Effect.flatMap(HttpServerRequest.toWeb),
        Effect.flatMap(handleDue),
        Effect.map(HttpServerResponse.fromWeb),
        Effect.provideService(WebhookReceipts, receipts),
      ),
    );

    if (Option.isSome(receiver)) {
      yield* router.add(
        "POST",
        DAILY_RECEIVER_PATH,
        HttpServerRequest.HttpServerRequest.pipe(
          Effect.flatMap(HttpServerRequest.toWeb),
          Effect.flatMap(receiver.value.handle),
          Effect.map(HttpServerResponse.fromWeb),
        ),
      );
    }

    yield* router.add(
      "POST",
      DAILY_JOB_PATH,
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        return hasBearer(request.headers.authorization, jobsSecret)
          ? HttpServerResponse.jsonUnsafe({ due: yield* daily.schedule })
          : HttpServerResponse.empty({ status: 401 });
      }),
    );
  }),
);
