import "server-only";
import { StripeClient, Subscriptions } from "@would-you/billing";
import { DatabaseLive, GatewayShards, Guilds } from "@would-you/database";
import { Layer, ManagedRuntime } from "effect";

const WebsiteLive = Subscriptions.layer.pipe(
  Layer.provideMerge(StripeClient.layer),
  Layer.provideMerge(Layer.mergeAll(Guilds.layer, GatewayShards.layer)),
  Layer.provide(DatabaseLive),
);

const createRuntime = () => ManagedRuntime.make(WebsiteLive);

const shared = globalThis as typeof globalThis & { websiteRuntime?: ReturnType<typeof createRuntime> };

shared.websiteRuntime ??= createRuntime();

export const runtime = shared.websiteRuntime;
