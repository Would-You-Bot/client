import { Clock, Context, Effect, Layer, Redacted } from "effect";
import Stripe from "stripe";
import { AppConfig } from "../config/app-config.ts";
import { ServiceError } from "../errors/service-error.ts";

export interface Subscription {
  readonly expiresAt: Date;
  readonly userId: string | null;
}

export class Subscriptions extends Context.Service<
  Subscriptions,
  {
    readonly findActive: (guildId: string) => Effect.Effect<Subscription | null, ServiceError>;
  }
>()("@would-you/interactions/services/Subscriptions") {
  static readonly layer = Layer.effect(
    Subscriptions,
    Effect.gen(function* () {
      const { stripeKey } = yield* AppConfig;
      const stripe = stripeKey === null ? null : new Stripe(Redacted.value(stripeKey));

      return Subscriptions.of({
        findActive: Effect.fn("Subscriptions.findActive")(function* (guildId: string) {
          if (stripe === null) {
            return yield* new ServiceError({
              service: "stripe",
              cause: new Error("STRIPE_SECRET_KEY is not set"),
            });
          }
          const found = yield* Effect.tryPromise({
            try: () =>
              stripe.subscriptions.search({ query: `metadata['serverId']:'${guildId}'`, limit: 100 }),
            catch: (cause) => new ServiceError({ service: "stripe", cause }),
          });
          const now = yield* Clock.currentTimeMillis;
          const [latest] = found.data
            .flatMap(({ items, metadata }) =>
              items.data.map((item) => ({
                expiresAt: new Date(item.current_period_end * 1000),
                userId: metadata.userId ?? null,
              })),
            )
            .filter(({ expiresAt }) => expiresAt.getTime() > now)
            .sort((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime());
          return latest ?? null;
        }),
      });
    }),
  );
}
