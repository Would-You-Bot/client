import "server-only";
import { StripeClient } from "@would-you/billing";
import { Effect } from "effect";
import type { DiscordProfile } from "@/types/discord";

export const customerOf = Effect.fn("customerOf")(function* ({ id, username }: DiscordProfile) {
  const { call } = yield* StripeClient;
  const found = yield* call("customers.search", (stripe) =>
    stripe.customers.search({ query: `metadata["userID"]: "${id}"`, limit: 1 }),
  );
  const [customer] = found.data;
  if (customer !== undefined) return customer.id;
  const created = yield* call("customers.create", (stripe) =>
    stripe.customers.create(
      { name: username, metadata: { userID: id } },
      { idempotencyKey: `customer:${id}` },
    ),
  );
  return created.id;
});
