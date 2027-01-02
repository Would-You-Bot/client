import { Config, Context, Effect, Layer, Option, Redacted } from "effect";
import Stripe from "stripe";
import { BillingError } from "../errors/billing-error.ts";

export class StripeClient extends Context.Service<
  StripeClient,
  {
    readonly call: <A>(
      operation: string,
      run: (stripe: Stripe) => Promise<A>,
    ) => Effect.Effect<A, BillingError>;
  }
>()("@would-you/billing/services/StripeClient") {
  static readonly fromStripe = (stripe: Stripe) =>
    StripeClient.of({
      call: (operation, run) =>
        Effect.tryPromise({
          try: () => run(stripe),
          catch: (cause) => new BillingError({ operation, cause }),
        }),
    });

  static readonly layer = Layer.effect(
    StripeClient,
    Effect.gen(function* () {
      const key = yield* Config.Redacted("STRIPE_SECRET_KEY").pipe(Config.option);
      if (Option.isSome(key)) return StripeClient.fromStripe(new Stripe(Redacted.value(key.value)));
      return StripeClient.of({
        call: (operation) =>
          Effect.fail(new BillingError({ operation, cause: new Error("STRIPE_SECRET_KEY is not set") })),
      });
    }),
  );
}
