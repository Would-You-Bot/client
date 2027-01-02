import "server-only";
import { StripeClient } from "@would-you/billing";
import { Effect } from "effect";
import type { DiscordProfile } from "@/types/discord";

type Customer = Pick<DiscordProfile, "id" | "username">;

export const findCustomer = Effect.fn("findCustomer")(function* (userId: string) {
  const { call } = yield* StripeClient;
  const found = yield* call("customers.search", (stripe) =>
    stripe.customers.search({ query: `metadata["userID"]: "${userId}"`, limit: 1 }),
  );
  return found.data[0]?.id ?? null;
});

export const customerOf = Effect.fn("customerOf")(function* ({ id, username }: Customer) {
  const existing = yield* findCustomer(id);
  if (existing !== null) return existing;
  const { call } = yield* StripeClient;
  const created = yield* call("customers.create", (stripe) =>
    stripe.customers.create(
      { name: username, metadata: { userID: id } },
      { idempotencyKey: `customer:${id}:${username}` },
    ),
  );
  return created.id;
});
