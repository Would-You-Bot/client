import { deliveryOptions, memoryQueue, Webhooks, worker } from "@webhook-sdk/core";
import { nodeHttpClient } from "@webhook-sdk/core/node";
import { postgres, postgresReceipts } from "@webhook-sdk/core/postgres";
import { qstash } from "@webhook-sdk/core/qstash";
import { Effect, Layer } from "effect";
import { AppConfig } from "../config/app-config.ts";
import { DAILY_RECEIVER_PATH } from "../constants/daily.ts";

const QueueLive = Layer.unwrap(
  Effect.gen(function* () {
    const { publicUrl, qstash: keys, qstashUrl } = yield* AppConfig;
    if (keys === null) {
      yield* Effect.logWarning("QStash is not set up, so daily messages use the in-memory queue");
      return memoryQueue;
    }
    return qstash({ ...keys, baseUrl: qstashUrl, destination: `${publicUrl}${DAILY_RECEIVER_PATH}` });
  }),
);

const DeliveryOptionsLive = deliveryOptions({
  allowPrivateNetworks: true,
  retrySchedule: ["30 seconds", "2 minutes", "5 minutes", "10 minutes"],
  timeout: "30 seconds",
  userAgent: "would-you-interactions",
});

export const WebhooksLive = Layer.mergeAll(Webhooks.layer, worker({ concurrency: 20 })).pipe(
  Layer.provideMerge(Layer.mergeAll(QueueLive, postgres, postgresReceipts)),
  Layer.provide(nodeHttpClient),
  Layer.provideMerge(DeliveryOptionsLive),
);
