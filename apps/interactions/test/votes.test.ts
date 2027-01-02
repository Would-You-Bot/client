import { createHmac } from "node:crypto";
import { assert, describe, it, layer } from "@effect/vitest";
import { Effect, Layer, Redacted } from "effect";
import { HttpRouter } from "effect/http";
import { VoteRoutes } from "../src/routes/votes.ts";
import { isSignedByTopgg } from "../src/utils/topgg-signature.ts";
import { FakeDiscord } from "./support/fake-discord.ts";
import { TestServices } from "./support/services.ts";

const BOT = "981649513427111957";
const secret = Redacted.make("whs_secret");

const sign = (body: string, timestamp = Math.floor(Date.now() / 1000)) =>
  `t=${timestamp},v1=${createHmac("sha256", Redacted.value(secret)).update(`${timestamp}.${body}`).digest("hex")}`;

const request = (path: string, body: unknown, headers: (body: string) => Record<string, string>) => {
  const text = JSON.stringify(body);
  return new Request(`http://localhost${path}`, {
    method: "POST",
    body: text,
    headers: { "content-type": "application/json", ...headers(text) },
  });
};

const signedVote = (id: string) =>
  request(
    "/votes/topgg",
    {
      type: "vote.create",
      data: {
        id,
        weight: 1,
        project: { id: "1", type: "bot", platform: "discord", platform_id: BOT },
        user: { id: "2", platform_id: "800000000000000011", name: "dominikdev", avatar_url: null },
      },
    },
    (body) => ({ "x-topgg-signature": sign(body) }),
  );

const legacyVote = (user: string, type = "upvote", authorization = "legacy-secret") =>
  request("/votes/topgg", { bot: BOT, user, type, isWeekend: false }, () => ({ authorization }));

describe("top.gg signature", () => {
  it("only accepts a fresh signature of exactly this body", () => {
    const now = Date.now();
    const valid = { header: sign("{}"), body: "{}", secret, now };
    assert.isTrue(isSignedByTopgg(valid));
    assert.isFalse(isSignedByTopgg({ ...valid, body: "{ }" }));
    assert.isFalse(isSignedByTopgg({ ...valid, now: now + 301_000 }));
    assert.isFalse(isSignedByTopgg({ ...valid, header: "t=1,v1=nope" }));
  });
});

layer(TestServices, { timeout: "30 seconds", excludeTestServices: true })("votes", (it) => {
  const send = Effect.fnUntraced(function* (requests: ReadonlyArray<Request>) {
    const discord = yield* FakeDiscord;
    const context = yield* Effect.context<Layer.Success<typeof TestServices>>();
    const { dispose, handler } = HttpRouter.toWebHandler(
      VoteRoutes.pipe(Layer.provide(Layer.succeedContext(context))),
      {
        disableLogger: true,
      },
    );
    const logs = () => discord.requests.filter(({ path }) => path.includes("/webhooks/600000000000000003/"));
    const before = logs().length;
    const responses = yield* Effect.promise(() => Promise.all(requests.map((item) => handler(item))));
    yield* Effect.sleep("400 millis");
    yield* Effect.promise(dispose);
    return { statuses: responses.map(({ status }) => status), logs: logs().slice(before) };
  });

  it.effect("posts a vote once, even when top.gg sends it several times at once", () =>
    Effect.gen(function* () {
      const { logs, statuses } = yield* send([signedVote("1"), signedVote("1"), signedVote("1")]);
      assert.deepStrictEqual(statuses, [204, 204, 204]);
      assert.strictEqual(logs.length, 1);
      assert.strictEqual(logs[0]?.body.username, "dominikdev");
      assert.include(String(logs[0]?.body.content), `Voted for me on <https://top.gg/bot/${BOT}/vote>`);
      assert.strictEqual((yield* send([signedVote("2")])).logs.length, 1);
    }),
  );

  it.effect("does the same for old webhooks, which have no vote id", () =>
    Effect.gen(function* () {
      const first = "800000000000000012";
      const { logs } = yield* send([legacyVote(first), legacyVote(first), legacyVote("800000000000000013")]);
      assert.strictEqual(logs.length, 2);
      assert.strictEqual(
        (yield* send([legacyVote(first, "test"), legacyVote(first, "test")])).logs.length,
        2,
      );
    }),
  );

  it.effect("turns away requests without the right secret", () =>
    Effect.gen(function* () {
      const { logs, statuses } = yield* send([
        legacyVote("800000000000000014", "upvote", "wrong"),
        request("/votes/topgg", {}, () => ({ "x-topgg-signature": "t=1,v1=00" })),
        request("/votes/dscbot", {}, () => ({})),
        request("/votes/dscbot", {}, () => ({ authorization: "dscbot-secret" })),
      ]);
      assert.deepStrictEqual(statuses, [401, 401, 401, 400]);
      assert.strictEqual(logs.length, 0);
    }),
  );
});
