import { assert, layer } from "@effect/vitest";
import { ChannelWebhooks, DailyRuns, GatewayShards, Guilds } from "@would-you/database";
import { Effect } from "effect";
import { LOGO_URL } from "../src/constants/links.ts";
import { DailyMessages } from "../src/services/daily-messages.ts";
import { GatewayEvents } from "../src/services/gateway-events.ts";
import { channelMode } from "../src/utils/questions.ts";
import { FakeDiscord } from "./support/fake-discord.ts";
import { textOf } from "./support/interactions.ts";
import { TestServices } from "./support/services.ts";

const server = {
  id: "210000000000000001",
  name: "238428824 @everyone",
  icon: null,
  ownerId: "220000000000000001",
  memberCount: 1234,
  features: ["VERIFIED"],
  vanityUrlCode: null,
};
const member = {
  id: "230000000000000001",
  username: "newbie",
  global_name: "New",
  discriminator: "0",
  avatar: null,
};
const shard = { status: "Ready", ping: 20, memberCount: 10, featuredGuilds: [] };
const event = (type: string, data: unknown) =>
  ({ id: crypto.randomUUID(), type, timestamp: new Date(), data }) as never;

layer(TestServices, { timeout: "30 seconds", excludeTestServices: true })("gateway events", (it) => {
  it.effect("log joined and left servers with the total server count", () =>
    Effect.gen(function* () {
      const { handle } = yield* GatewayEvents;
      const shards = yield* GatewayShards;
      const guilds = yield* Guilds;
      const webhooks = yield* ChannelWebhooks;
      const { requests } = yield* FakeDiscord;
      yield* shards.report(2, [
        { ...shard, shardId: 0, guildCount: 18_000 },
        { ...shard, shardId: 1, guildCount: 19_233 },
      ]);

      yield* handle(event("guild.joined", { guild: server, shardId: 1, shardGuildCount: 19_234 }));
      const joined = requests.find(({ path }) => path.includes("/600000000000000002/"));
      assert.match(String(joined?.body.content), /Joined 238428824 @everyone .*I'm now in 37234 guilds\.$/);
      assert.deepStrictEqual(joined?.body.allowed_mentions, { parse: [] });
      assert.include(
        textOf(requests.find(({ path }) => path.includes("/600000000000000001/"))?.body),
        "1,234",
      );

      yield* guilds.update(server.id, { dailyEnabled: true, dailyChannelId: "1" });
      yield* webhooks.save({
        channelId: "1",
        guildId: server.id,
        webhookId: "2",
        webhookToken: "3",
        avatarUrl: null,
      });
      yield* handle(event("guild.left", { guild: server, shardId: 1, shardGuildCount: 19_233 }));
      assert.match(
        String(requests.at(-1)?.body.content ?? requests.at(-2)?.body.content),
        /Left .*37233 guilds\.$/,
      );
      assert.isFalse((yield* guilds.find(server.id))?.dailyEnabled);
      assert.isNull(yield* webhooks.find("1"));
    }),
  );

  it.effect("welcome new members but never bots, and only ping them", () =>
    Effect.gen(function* () {
      const { handle } = yield* GatewayEvents;
      const guilds = yield* Guilds;
      const { requests } = yield* FakeDiscord;
      const guild = { ...server, id: "210000000000000002", name: "Home" };
      const sent = () =>
        requests.filter(({ path }) => path.endsWith("/channels/310000000000000001/messages"));
      yield* guilds.update(guild.id, {
        welcomeEnabled: true,
        welcomeChannelId: "310000000000000001",
        welcomeMessage: "@everyone Hi {{@mention}} from {{guild_name}}{{new_line}}{{question}}",
      });
      yield* handle(event("member.joined", { guild, user: { ...member, bot: true } }));
      assert.strictEqual(sent().length, 0);
      yield* handle(event("member.joined", { guild, user: member }));
      const [message] = sent();
      assert.include(String(message?.body.content), `Hi <@${member.id}> from Home\n`);
      assert.deepStrictEqual(message?.body.allowed_mentions, { parse: [], users: [member.id], roles: [] });
    }),
  );

  it.effect("show the avatar of the server by giving it to the webhook", () =>
    Effect.gen(function* () {
      const guilds = yield* Guilds;
      const runs = yield* DailyRuns;
      const daily = yield* DailyMessages;
      const webhooks = yield* ChannelWebhooks;
      const discord = yield* FakeDiscord;
      const guildId = "210000000000000005";
      const channelId = "320000000000000005";
      const webhookId = "410000000000000005";
      const now = new Date();
      let days = 0;
      yield* webhooks.save({ channelId, guildId, webhookId, webhookToken: "secret", avatarUrl: null });
      const send = Effect.fn(function* (webhookAvatar: string | null, premium: boolean) {
        yield* guilds.update(guildId, {
          dailyEnabled: true,
          dailyChannelId: channelId,
          dailyTimezone: "UTC",
          dailyTime: now.toISOString().slice(11, 16),
          premium,
          webhookAvatar,
        });
        const due = yield* runs.claimDue(new Date(now.getTime() + days++ * 86_400_000));
        yield* runs.markQueued(due);
        const localDate = due.find((run) => run.guildId === guildId)?.localDate ?? "";
        const before = discord.requests.length;
        yield* daily.deliver({ guildId, localDate, scheduledAt: now.toISOString() });
        const requests = discord.requests.slice(before);
        return {
          avatars: requests.filter(({ method }) => method === "PATCH").map(({ body }) => body.avatar),
          link: requests.find(({ method, path }) => method === "POST" && path.includes(webhookId))?.body
            .avatar_url,
        };
      });

      const picture = "https://bucket.test/axolotl";
      assert.deepStrictEqual(yield* send(picture, true), { avatars: [`data:${picture}`], link: undefined });
      assert.deepStrictEqual(yield* send(picture, true), { avatars: [], link: undefined });
      const missing = "https://bucket.test/missing";
      assert.deepStrictEqual(yield* send(missing, true), { avatars: [], link: missing });
      assert.deepStrictEqual(yield* send(picture, false), { avatars: [`data:${LOGO_URL}`], link: undefined });
      yield* guilds.update(guildId, { dailyEnabled: false });
    }),
  );

  it.effect("send a daily message once, and explain why it was turned off when it cannot be sent", () =>
    Effect.gen(function* () {
      const guilds = yield* Guilds;
      const runs = yield* DailyRuns;
      const daily = yield* DailyMessages;
      const discord = yield* FakeDiscord;
      const now = new Date();
      const time = now.toISOString().slice(11, 16);
      const settings = {
        dailyEnabled: true,
        dailyTimezone: "UTC",
        dailyTime: time,
        dailyRoleId: "240000000000000001",
      };
      yield* guilds.update("210000000000000003", {
        ...settings,
        dailyChannelId: "320000000000000001",
        dailyThread: true,
      });
      yield* guilds.update("210000000000000004", { ...settings, dailyChannelId: "320000000000000002" });
      discord.failures.set(/POST .*\/channels\/320000000000000002\/webhooks$/, { status: 403, code: 50013 });

      const due = yield* runs.claimDue(now);
      assert.strictEqual(due.length, 2);
      const message = (guildId: string) => ({
        guildId,
        localDate: due.find((run) => run.guildId === guildId)?.localDate ?? "",
        scheduledAt: now.toISOString(),
      });
      const posts = () =>
        discord.requests.filter(({ path }) => path.endsWith("/webhooks/400000000000000001/token"));
      yield* daily.deliver(message("210000000000000003"));
      yield* daily.deliver(message("210000000000000003"));
      assert.strictEqual(posts().length, 1);
      assert.strictEqual(posts()[0]?.body.content, "<@&240000000000000001>");
      assert.isTrue(discord.requests.some(({ path }) => path.endsWith("/threads")));

      yield* daily.deliver(message("210000000000000004"));
      const broken = yield* guilds.find("210000000000000004");
      assert.isFalse(broken?.dailyEnabled);
      assert.isString(broken?.dailyError);
    }),
  );

  it.effect("replace a deleted webhook, also when the proxy answers for Discord", () =>
    Effect.gen(function* () {
      const guilds = yield* Guilds;
      const runs = yield* DailyRuns;
      const daily = yield* DailyMessages;
      const webhooks = yield* ChannelWebhooks;
      const discord = yield* FakeDiscord;
      const guildId = "210000000000000006";
      const channelId = "320000000000000006";
      const webhookId = "410000000000000006";
      const now = new Date();
      yield* guilds.update(guildId, {
        dailyEnabled: true,
        dailyChannelId: channelId,
        dailyTimezone: "UTC",
        dailyTime: now.toISOString().slice(11, 16),
      });
      const failures = [
        [/PATCH .*410000000000000006/, { status: 404, code: 10015 }],
        [/PATCH .*410000000000000006/, { status: 404 }],
        [/POST .*webhooks\/410000000000000006/, { status: 404 }],
      ] as const;
      for (const [day, [pattern, failure]] of failures.entries()) {
        yield* webhooks.save({ channelId, guildId, webhookId, webhookToken: "secret", avatarUrl: null });
        discord.failures.set(pattern, failure);
        const due = yield* runs.claimDue(new Date(now.getTime() + day * 86_400_000));
        yield* runs.markQueued(due);
        const localDate = due.find((run) => run.guildId === guildId)?.localDate ?? "";
        yield* daily.deliver({ guildId, localDate, scheduledAt: now.toISOString() });
        discord.failures.delete(pattern);
        assert.strictEqual((yield* webhooks.find(channelId))?.webhookId, "400000000000000001");
        assert.isNotNull((yield* runs.find({ guildId, localDate }))?.messageId);
      }
      yield* guilds.update(guildId, { dailyEnabled: false });
    }),
  );

  it.effect("use the welcome type only in the welcome channel", () =>
    Effect.gen(function* () {
      const guild = yield* (yield* Guilds).update("210000000000000005", {
        welcomeEnabled: true,
        welcomeChannelId: "320000000000000005",
        welcomeType: "custom",
        questionMode: "regular",
      });
      assert.strictEqual(yield* channelMode(guild, "320000000000000005"), "custom");
      assert.strictEqual(yield* channelMode(guild, "320000000000000006"), "regular");
    }),
  );
});
