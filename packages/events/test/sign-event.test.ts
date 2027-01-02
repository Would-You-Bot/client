import { assert, describe, it } from "@effect/vitest";
import { handleWebhook, memoryReceipts, Signer } from "@webhook-sdk/core";
import { Effect, Redacted } from "effect";
import {
  type GatewayEvent,
  GuildJoined,
  gatewayEvents,
  InteractionCreated,
  signEvent,
} from "../src/index.ts";

const secret = Redacted.make("whsec_c2VjcmV0LXNlY3JldC1zZWNyZXQtc2VjcmV0");
const guild = {
  id: "1",
  name: "Test",
  icon: null,
  ownerId: "2",
  memberCount: 3,
  features: [],
  vanityUrlCode: null,
};

const receiver = (received: string[]) =>
  handleWebhook({
    events: gatewayEvents as ReadonlyArray<GatewayEvent>,
    secret,
    onEvent: (event) => Effect.sync(() => received.push(event.type)),
  });

const request = (signed: { headers: Readonly<Record<string, string>>; body: string }) =>
  new Request("http://localhost/gateway/events", {
    method: "POST",
    headers: signed.headers,
    body: signed.body,
  });

describe("signEvent", () => {
  it.live("is accepted once and then recognised as a repeat", () =>
    Effect.gen(function* () {
      const received: string[] = [];
      const signed = yield* signEvent(
        GuildJoined,
        "evt_1",
        { guild, shardId: 0, shardGuildCount: 1 },
        secret,
      );
      const handle = receiver(received);
      assert.strictEqual((yield* handle(request(signed))).status, 204);
      assert.strictEqual((yield* handle(request(signed))).status, 204);
      assert.deepStrictEqual(received, ["guild.joined"]);
    }).pipe(Effect.provide([Signer.layer, memoryReceipts])),
  );

  it.live("is refused when the body was changed", () =>
    Effect.gen(function* () {
      const received: string[] = [];
      const signed = yield* signEvent(
        GuildJoined,
        "evt_2",
        { guild, shardId: 0, shardGuildCount: 1 },
        secret,
      );
      const response = yield* receiver(received)(request({ ...signed, body: `${signed.body} ` }));
      assert.strictEqual(response.status, 401);
      assert.deepStrictEqual(received, []);
    }).pipe(Effect.provide([Signer.layer, memoryReceipts])),
  );

  it.live("carries Discord's own payload unchanged", () =>
    Effect.gen(function* () {
      const interaction = { id: "1", token: "t", type: 1, extra: { nested: [1] } } as never;
      const signed = yield* signEvent(InteractionCreated, "evt_3", { interaction }, secret);
      assert.deepStrictEqual(JSON.parse(signed.body).data.interaction, interaction);
    }).pipe(Effect.provide(Signer.layer)),
  );
});
