import { assert, describe, it, layer } from "@effect/vitest";
import { Guilds, RepositoriesLive } from "@would-you/database";
import { TestDatabase } from "@would-you/database/testing";
import { Effect, Layer } from "effect";
import type Stripe from "stripe";
import { StripeClient, Subscriptions, subscriptionOfEvent } from "../src/index.ts";

const DAY = 86_400_000;
const inDays = (days: number) => Math.floor((Date.now() + days * DAY) / 1000);

const subscription = (
  id: string,
  serverId: string | undefined,
  status: Stripe.Subscription.Status,
  end = inDays(30),
  details: { readonly start?: number; readonly cancels?: boolean } = {},
) => ({
  id,
  status,
  cancel_at: null,
  cancel_at_period_end: details.cancels ?? false,
  metadata: serverId === undefined ? {} : { serverId, userId: "700000000000000001" },
  items: { data: [{ current_period_start: details.start ?? inDays(0), current_period_end: end }] },
});

const store = new Map<string, ReturnType<typeof subscription>>();
const save = (...entries: ReadonlyArray<ReturnType<typeof subscription>>) =>
  Effect.sync(() => {
    for (const entry of entries) store.set(entry.id, entry);
  });

const fakeStripe = {
  subscriptions: {
    retrieve: async (id: string) => store.get(id),
    search: async ({ query }: { query: string }) => ({
      data: [...store.values()].filter(
        ({ metadata }) => metadata.serverId !== undefined && query.includes(`'${metadata.serverId}'`),
      ),
    }),
  },
} as unknown as Stripe;

const TestLive = Subscriptions.layer.pipe(
  Layer.provide(Layer.succeed(StripeClient, StripeClient.fromStripe(fakeStripe))),
  Layer.provideMerge(RepositoriesLive),
  Layer.provideMerge(TestDatabase),
);

layer(TestLive, { timeout: "60 seconds" })("Subscriptions", (it) => {
  it.effect("turns premium on for a payment and off once it ends", () =>
    Effect.gen(function* () {
      const guilds = yield* Guilds;
      const { sync } = yield* Subscriptions;
      const guildId = "210000000000000001";
      yield* save(subscription("sub_a", guildId, "active"));
      yield* sync("sub_a");
      const paid = yield* guilds.ensure(guildId);
      assert.isTrue(paid.premium);
      assert.strictEqual(paid.premiumUserId, "700000000000000001");

      yield* save(subscription("sub_a", guildId, "past_due"));
      yield* sync("sub_a");
      assert.isTrue((yield* guilds.ensure(guildId)).premium);

      yield* save(subscription("sub_a", guildId, "canceled"));
      yield* sync("sub_a");
      assert.isFalse((yield* guilds.ensure(guildId)).premium);
    }),
  );

  it.effect("keeps premium while another subscription pays for the server", () =>
    Effect.gen(function* () {
      const guilds = yield* Guilds;
      const { sync } = yield* Subscriptions;
      const guildId = "210000000000000002";
      const end = inDays(10);
      yield* save(
        subscription("sub_old", guildId, "active"),
        subscription("sub_new", guildId, "active", end),
      );
      yield* sync("sub_old");
      yield* save(subscription("sub_old", guildId, "canceled"));
      yield* sync("sub_old");
      const guild = yield* guilds.ensure(guildId);
      assert.isTrue(guild.premium);
      assert.strictEqual(guild.premiumExpiresAt?.getTime(), end * 1000 + 3 * DAY);
    }),
  );

  it.effect("keeps premium while a renewal is still being charged", () =>
    Effect.gen(function* () {
      const guilds = yield* Guilds;
      const { findActive, sync } = yield* Subscriptions;
      const guildId = "210000000000000005";
      const ended = inDays(-1);
      yield* save(subscription("sub_r", guildId, "active", ended));
      yield* sync("sub_r");
      const renewing = yield* guilds.ensure(guildId);
      assert.strictEqual(renewing.premiumExpiresAt?.getTime(), ended * 1000 + 3 * DAY);

      yield* save(subscription("sub_r", guildId, "past_due", inDays(29), { start: ended }));
      yield* sync("sub_r");
      const retrying = yield* guilds.ensure(guildId);
      assert.strictEqual(retrying.premiumExpiresAt?.getTime(), ended * 1000 + 15 * DAY);
      assert.isNotNull(yield* findActive(guildId));

      yield* save(subscription("sub_r", guildId, "canceled", inDays(29), { start: ended }));
      yield* sync("sub_r");
      assert.isFalse((yield* guilds.ensure(guildId)).premium);
      assert.isNull(yield* findActive(guildId));
    }),
  );

  it.effect("adds no extra days to a subscription that does not renew", () =>
    Effect.gen(function* () {
      const guildId = "210000000000000006";
      const end = inDays(5);
      yield* save(subscription("sub_e", guildId, "active", end, { cancels: true }));
      yield* (yield* Subscriptions).sync("sub_e");
      const guild = yield* (yield* Guilds).ensure(guildId);
      assert.strictEqual(guild.premiumExpiresAt?.getTime(), end * 1000);
    }),
  );

  it.effect("never takes lifetime premium away", () =>
    Effect.gen(function* () {
      const guilds = yield* Guilds;
      const { sync } = yield* Subscriptions;
      const guildId = "210000000000000003";
      yield* guilds.grantPremium(guildId, { expiresAt: null, userId: null });
      yield* save(subscription("sub_c", guildId, "canceled"));
      yield* sync("sub_c");
      assert.isTrue((yield* guilds.ensure(guildId)).premium);
    }),
  );

  it.effect("ignores subscriptions that belong to no server", () =>
    Effect.gen(function* () {
      yield* save(subscription("sub_d", undefined, "active"));
      yield* (yield* Subscriptions).sync("sub_d");
    }),
  );
});

describe("subscriptionOfEvent", () => {
  const event = (type: string, object: unknown) => ({ type, data: { object } }) as Stripe.Event;

  it("finds the subscription of old and new invoices", () => {
    const current = { parent: { subscription_details: { subscription: "sub_1" } } };
    assert.strictEqual(subscriptionOfEvent(event("invoice.paid", current)), "sub_1");
    assert.strictEqual(subscriptionOfEvent(event("invoice.paid", { subscription: "sub_2" })), "sub_2");
    assert.strictEqual(subscriptionOfEvent(event("invoice.payment_failed", current)), "sub_1");
    assert.isNull(subscriptionOfEvent(event("invoice.paid", { parent: null })));
    assert.strictEqual(subscriptionOfEvent(event("customer.subscription.deleted", { id: "sub_3" })), "sub_3");
    assert.isNull(subscriptionOfEvent(event("charge.refunded", { id: "ch_1" })));
  });
});
