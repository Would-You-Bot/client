import { createServer } from "node:http";
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node";
import { WebhookVerifier } from "@webhook-sdk/core";
import { StripeClient, Subscriptions } from "@would-you/billing";
import { DatabaseLive, MigrationsLive, RepositoriesLive } from "@would-you/database";
import { Effect, Layer } from "effect";
import { FetchHttpClient, HttpRouter } from "effect/http";
import { AppConfig } from "./config/app-config.ts";
import { CommandsLive } from "./layers/commands.ts";
import { SchedulerLive } from "./layers/scheduler.ts";
import { WebhooksLive } from "./layers/webhooks.ts";
import { DailyRoutes } from "./routes/daily.ts";
import { GatewayRoutes } from "./routes/gateway.ts";
import { InteractionRoutes } from "./routes/interactions.ts";
import { StatsRoutes } from "./routes/stats.ts";
import { StatusRoutes } from "./routes/status.ts";
import { VoteRoutes } from "./routes/votes.ts";
import { AvatarStorage } from "./services/avatar-storage.ts";
import { DailyEndpoint } from "./services/daily-endpoint.ts";
import { DailyMessages } from "./services/daily-messages.ts";
import { Directories } from "./services/directories.ts";
import { Discord } from "./services/discord.ts";
import { DiscordPremium } from "./services/discord-premium.ts";
import { GatewayEvents } from "./services/gateway-events.ts";
import { HigherLowerImages } from "./services/higher-lower-images.ts";
import { InteractionVerifier } from "./services/interaction-verifier.ts";
import { Interactions } from "./services/interactions.ts";
import { LogWebhooks } from "./services/log-webhooks.ts";
import { QuestionReactions } from "./services/question-reactions.ts";
import { ServerLogs } from "./services/server-logs.ts";
import { TwoTruthsReveals } from "./services/two-truths-reveals.ts";
import { VoteLogs } from "./services/vote-logs.ts";
import { WebhookAvatars } from "./services/webhook-avatars.ts";
import { Welcomes } from "./services/welcomes.ts";

const ServerLive = Layer.unwrap(
  AppConfig.pipe(Effect.map(({ port }) => NodeHttpServer.layer(createServer, { port }))),
);

const DataLive = RepositoriesLive.pipe(Layer.provideMerge(MigrationsLive), Layer.provideMerge(DatabaseLive));

const IntegrationsLive = Layer.mergeAll(
  AvatarStorage.layer,
  Directories.layer,
  HigherLowerImages.layer,
  InteractionVerifier.layer,
  QuestionReactions.layer,
  ServerLogs.layer,
  Subscriptions.layer.pipe(Layer.provide(StripeClient.layer)),
  TwoTruthsReveals.layer,
  VoteLogs.layer,
  Welcomes.layer,
  WebhookAvatars.layer,
  WebhookVerifier.layer,
).pipe(Layer.provideMerge(LogWebhooks.layer), Layer.provideMerge(Discord.layer));

const ServicesLive = Layer.mergeAll(DailyEndpoint.layer, DailyMessages.layer, GatewayEvents.layer).pipe(
  Layer.provideMerge(Layer.mergeAll(Interactions.layer, DiscordPremium.layer)),
  Layer.provideMerge(WebhooksLive),
  Layer.provideMerge(IntegrationsLive),
  Layer.provideMerge(DataLive),
  Layer.provideMerge(FetchHttpClient.layer),
  Layer.provideMerge(AppConfig.layer),
);

const RoutesLive = Layer.mergeAll(
  InteractionRoutes,
  GatewayRoutes,
  DailyRoutes,
  StatsRoutes,
  StatusRoutes,
  VoteRoutes,
);

HttpRouter.serve(RoutesLive, { disableLogger: true }).pipe(
  Layer.merge(Layer.mergeAll(SchedulerLive, CommandsLive)),
  Layer.provide(ServerLive),
  Layer.provide(ServicesLive),
  Layer.launch,
  NodeRuntime.runMain,
);
