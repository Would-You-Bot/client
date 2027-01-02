import { memoryQueue, memoryReceipts, memoryStore, Webhooks } from "@webhook-sdk/core";
import { nodeHttpClient } from "@webhook-sdk/core/node";
import { StripeClient, Subscriptions } from "@would-you/billing";
import { Questions, RepositoriesLive } from "@would-you/database";
import { TestDatabase } from "@would-you/database/testing";
import type { Question } from "@would-you/domain";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { AppConfig } from "../../src/config/app-config.ts";
import { ServiceError } from "../../src/errors/service-error.ts";
import { AvatarStorage } from "../../src/services/avatar-storage.ts";
import { DailyMessages } from "../../src/services/daily-messages.ts";
import { Discord } from "../../src/services/discord.ts";
import { DiscordPremium } from "../../src/services/discord-premium.ts";
import { GatewayEvents } from "../../src/services/gateway-events.ts";
import { HigherLowerImages } from "../../src/services/higher-lower-images.ts";
import { Interactions } from "../../src/services/interactions.ts";
import { LogWebhooks } from "../../src/services/log-webhooks.ts";
import { QuestionReactions } from "../../src/services/question-reactions.ts";
import { ServerLogs } from "../../src/services/server-logs.ts";
import { TwoTruthsReveals } from "../../src/services/two-truths-reveals.ts";
import { VoteLogs } from "../../src/services/vote-logs.ts";
import { WebhookAvatars } from "../../src/services/webhook-avatars.ts";
import { Welcomes } from "../../src/services/welcomes.ts";
import { FakeDiscord } from "./fake-discord.ts";

export const APPLICATION_ID = "100000000000000001";
export const PAYING_SERVER_ID = "210000000000000011";

const paidSubscription = () => ({
  id: "sub_paid",
  status: "active",
  cancel_at: null,
  cancel_at_period_end: false,
  metadata: { serverId: PAYING_SERVER_ID },
  items: { data: [{ current_period_start: 0, current_period_end: Math.floor(Date.now() / 1000) + 86_400 }] },
});

const question = (type: Question["type"]): Question => ({
  id: `${type}-1`,
  type,
  question: type === "wouldyourather" ? "Would you rather fly or swim?" : `A ${type} question?`,
  translations: {},
});

const ConfigLive = Layer.unwrap(
  FakeDiscord.pipe(
    Effect.map(({ url }) =>
      AppConfig.layer.pipe(
        Layer.provide(
          ConfigProvider.layer(
            ConfigProvider.fromUnknown({
              DISCORD_APPLICATION_ID: APPLICATION_ID,
              DISCORD_PUBLIC_KEY: "00".repeat(32),
              DISCORD_TOKEN: "token",
              DISCORD_API_URL: url,
              GATEWAY_FORWARD_SECRET: "whsec_c2VjcmV0LXNlY3JldC1zZWNyZXQtc2VjcmV0",
              LOG_PRIVATE: "https://discord.com/api/webhooks/600000000000000001/private",
              LOG_VOTES: "https://discord.com/api/webhooks/600000000000000003/votes",
              TOPGG_AUTH: "legacy-secret",
              TOPGG_WEBHOOK_SECRET: "whs_secret",
              DSCBOT_AUTH: "dscbot-secret",
              LOG_GUILDS: "https://discord.com/api/webhooks/600000000000000002/public",
            }),
          ),
        ),
      ),
    ),
  ),
);

const SeedLive = Layer.effectDiscard(
  Effect.gen(function* () {
    const questions = yield* Questions;
    yield* questions.seed(
      (["wouldyourather", "neverhaveiever", "truth", "dare", "wwyd", "topic", "mostlikelyto"] as const).map(
        question,
      ),
    );
  }),
);

const FakeStripeLive = Layer.succeed(
  StripeClient,
  StripeClient.fromStripe({
    subscriptions: {
      search: async ({ query }: { query: string }) => ({
        data: query.includes(PAYING_SERVER_ID) ? [paidSubscription()] : [],
      }),
    },
  } as unknown as Parameters<typeof StripeClient.fromStripe>[0]),
);

const FakeAvatarsLive = Layer.succeed(
  WebhookAvatars,
  WebhookAvatars.of({
    load: (url) =>
      url.includes("missing")
        ? Effect.fail(new ServiceError({ service: "avatars", cause: url }))
        : Effect.succeed(`data:${url}`),
  }),
);

const IntegrationsLive = Layer.mergeAll(
  AvatarStorage.layer,
  FakeAvatarsLive,
  HigherLowerImages.layer,
  QuestionReactions.layer,
  ServerLogs.layer,
  Subscriptions.layer.pipe(Layer.provide(FakeStripeLive)),
  TwoTruthsReveals.layer,
  VoteLogs.layer,
  Welcomes.layer,
).pipe(Layer.provideMerge(LogWebhooks.layer), Layer.provideMerge(Discord.layer));

const WebhooksLive = Webhooks.layer.pipe(
  Layer.provideMerge(Layer.mergeAll(memoryQueue, memoryStore, memoryReceipts)),
  Layer.provide(nodeHttpClient),
);

export const TestServices = Layer.mergeAll(DailyMessages.layer, GatewayEvents.layer).pipe(
  Layer.provideMerge(Layer.mergeAll(Interactions.layer, DiscordPremium.layer)),
  Layer.provideMerge(WebhooksLive),
  Layer.provideMerge(IntegrationsLive),
  Layer.provideMerge(SeedLive),
  Layer.provideMerge(RepositoriesLive),
  Layer.provideMerge(TestDatabase),
  Layer.provideMerge(FetchHttpClient.layer),
  Layer.provideMerge(ConfigLive),
  Layer.provideMerge(FakeDiscord.layer),
);
