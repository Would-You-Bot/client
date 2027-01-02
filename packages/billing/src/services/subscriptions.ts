import { type DatabaseError, Guilds } from "@would-you/database";
import { Clock, Context, Effect, Layer } from "effect";
import { ENDED_STATUSES } from "../constants/subscriptions.ts";
import type { BillingError } from "../errors/billing-error.ts";
import type { ActiveSubscription } from "../types/subscription.ts";
import { activeSubscription, latestSubscription } from "../utils/active-subscription.ts";
import { StripeClient } from "./stripe-client.ts";

export class Subscriptions extends Context.Service<
  Subscriptions,
  {
    readonly findActive: (guildId: string) => Effect.Effect<ActiveSubscription | null, BillingError>;
    readonly end: (
      guildId: string,
      subscriptionId: string | null,
    ) => Effect.Effect<void, BillingError | DatabaseError>;
    readonly sync: (subscriptionId: string) => Effect.Effect<void, BillingError | DatabaseError>;
  }
>()("@would-you/billing/services/Subscriptions") {
  static readonly layer = Layer.effect(
    Subscriptions,
    Effect.gen(function* () {
      const stripe = yield* StripeClient;
      const guilds = yield* Guilds;

      const findOther = Effect.fn("Subscriptions.findOther")(function* (
        guildId: string,
        endedId: string | null,
      ) {
        const found = yield* stripe.call("subscriptions.search", (client) =>
          client.subscriptions.search({ query: `metadata['serverId']:'${guildId}'`, limit: 100 }),
        );
        return latestSubscription(
          found.data.filter(({ id }) => id !== endedId),
          yield* Clock.currentTimeMillis,
        );
      });

      const end = Effect.fn("Subscriptions.end")(function* (guildId: string, subscriptionId: string | null) {
        const guild = yield* guilds.find(guildId);
        if (guild === null || (guild.premium && guild.premiumExpiresAt === null)) return;
        const other = yield* findOther(guildId, subscriptionId);
        yield* guilds.revokePremium(guildId);
        if (other !== null) yield* guilds.grantPremium(guildId, other);
      });

      return Subscriptions.of({
        findActive: (guildId) => findOther(guildId, null),
        end,
        sync: Effect.fn("Subscriptions.sync")(function* (subscriptionId: string) {
          const subscription = yield* stripe.call("subscriptions.retrieve", (client) =>
            client.subscriptions.retrieve(subscriptionId),
          );
          const guildId = subscription.metadata.serverId;
          if (guildId === undefined) return;
          const active = activeSubscription(subscription, yield* Clock.currentTimeMillis);
          if (active !== null) yield* guilds.grantPremium(guildId, active);
          else if (ENDED_STATUSES.has(subscription.status)) yield* end(guildId, subscriptionId);
        }),
      });
    }),
  );
}
