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
) => ({
  id,
  status,
  metadata: serverId === undefined ? {} : { serverId, userId: "700000000000000001" },
  items: { data: [{ current_period_end: end }] },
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
    assert.isNull(subscriptionOfEvent(event("invoice.paid", { parent: null })));
    assert.strictEqual(subscriptionOfEvent(event("customer.subscription.deleted", { id: "sub_3" })), "sub_3");
    assert.isNull(subscriptionOfEvent(event("charge.refunded", { id: "ch_1" })));
  });
});
