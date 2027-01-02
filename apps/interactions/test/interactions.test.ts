import { assert, layer } from "@effect/vitest";
import { Guilds, HigherLowerGames, Users } from "@would-you/database";
import { InteractionResponseType, MessageFlags } from "discord-api-types/v10";
import { Effect } from "effect";
import { commands } from "../src/commands/index.ts";
import { Interactions } from "../src/services/interactions.ts";
import { FakeDiscord } from "./support/fake-discord.ts";
import { bodyOf, command, customIds, press, textOf } from "./support/interactions.ts";
import { TestServices } from "./support/services.ts";

const isComponentsV2 = (flags = 0) => (flags & MessageFlags.IsComponentsV2) !== 0;
const isEphemeral = (flags = 0) => (flags & MessageFlags.Ephemeral) !== 0;

layer(TestServices, { timeout: "30 seconds", excludeTestServices: true })("interactions", (it) => {
  it.effect.each([
    "wouldyourather",
    "neverhaveiever",
    "truth",
    "dare",
    "random",
    "topic",
    "whatwouldyoudo",
    "mostlikelyto",
  ])("/%s answers with a classic embed", (name) =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const body = bodyOf(yield* handle(command(name, { guildId: "200000000000000021" })));
      assert.isFalse(isComponentsV2(body.flags));
      assert.match(body.embeds?.[0]?.footer?.text ?? "", /^Requested by player \| Type: /);
    }),
  );

  it.effect("switches between the three message styles", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const server = { guildId: "200000000000000022" };
      const pick = (style: string) =>
        handle(press("selectMenuMessageStyle", {}, { ...server, values: [style] }));

      assert.include(textOf(yield* handle(press("messageStyle", {}, server))), "selectMenuMessageStyle");
      assert.include(textOf(yield* pick("card")), "Card");
      const card = bodyOf(yield* handle(command("wouldyourather", server)));
      assert.isTrue(isComponentsV2(card.flags));
      assert.isUndefined(card.embeds);
      assert.match(
        textOf(card),
        /## Would You Rather.*"accessory":\{"type":11.*voting_.*Requested by player • Type: Would You Rather/,
      );

      yield* pick("classic");
      const classic = bodyOf(yield* handle(command("neverhaveiever", server)));
      assert.lengthOf(classic.embeds ?? [], 1);
      assert.isEmpty(classic.components ?? []);
      yield* Effect.sleep("400 millis");
      const { requests } = yield* FakeDiscord;
      const reactions = requests.filter(({ path }) => path.includes("/reactions/")).map(({ path }) => path);
      assert.isTrue(reactions.some((path) => path.endsWith(`/reactions/${encodeURIComponent("✅")}/@me`)));

      yield* pick("embed");
      assert.isDefined(bodyOf(yield* handle(command("topic", server))).embeds?.[0]);
    }),
  );

  it.effect("works in direct messages and where the app is only installed by a user", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const body = bodyOf(yield* handle(command("wouldyourather", { guildId: null })));
      assert.isDefined(body.embeds?.[0]);
      const settings = yield* handle(command("settings", { guildId: null }, [{ type: 1, name: "qotd" }]));
      assert.include(textOf(settings), "only usable on a Discord Server");
    }),
  );

  it.effect.each(["qotd", "cooldowns", "question-types", "utility", "welcome"])(
    "/settings %s opens a private components page",
    (page) =>
      Effect.gen(function* () {
        const { handle } = yield* Interactions;
        const body = bodyOf(
          yield* handle(
            command("settings", { guildId: `2000000000000000${30 + page.length}` }, [
              { type: 1, name: page },
            ]),
          ),
        );
        assert.isTrue(isComponentsV2(body.flags));
        assert.isTrue(isEphemeral(body.flags));
      }),
  );

  it.effect("keeps settings away from people without permission, also through buttons", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const guilds = yield* Guilds;
      const member = { guildId: "200000000000000051", permissions: "0" };
      yield* handle(press("dailyMsg", {}, member));
      yield* handle(press("welcome", {}, member));
      yield* handle(press("wycustom_accept", {}, member));
      const guild = yield* guilds.ensure(member.guildId);
      assert.isFalse(guild.dailyEnabled);
      assert.isFalse(guild.welcomeEnabled);

      yield* guilds.update(member.guildId, { settingsRoleId: "900000000000000001" });
      yield* handle(press("classicMode", {}, { ...member, roles: ["900000000000000001"] }));
      assert.strictEqual((yield* guilds.ensure(member.guildId)).messageStyle, "classic");
    }),
  );

  it.effect("holds people to the command and replay cooldowns", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const guilds = yield* Guilds;
      const server = { guildId: "200000000000000061" };
      yield* handle(command("truth", server));
      assert.include(textOf(yield* handle(command("truth", server))), "You can use this command again");
      assert.notInclude(textOf(yield* handle(command("dare", server))), "again");

      yield* handle(press("truth", {}, server));
      assert.include(textOf(yield* handle(press("dare", {}, server))), "You can use this button again");
      yield* guilds.update(server.guildId, { replayBy: "User" });
      yield* handle(press("truth", {}, { ...server, userId: "800000000000000002" }));
      assert.notInclude(
        textOf(yield* handle(press("truth", {}, { ...server, userId: "800000000000000003" }))),
        "You can use this button again",
      );
    }),
  );

  it.effect("reacts with the numbers of a split question in the classic style", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const server = { guildId: "200000000000000072" };
      const guilds = yield* Guilds;
      yield* guilds.update(server.guildId, { messageStyle: "classic", wyrSplit: true });
      assert.include(textOf(yield* handle(command("wouldyourather", server))), "1️⃣");
      yield* Effect.sleep("400 millis");
      const { requests } = yield* FakeDiscord;
      for (const emoji of ["1️⃣", "2️⃣"]) {
        assert.isTrue(
          requests.some(({ path }) => path.endsWith(`/reactions/${encodeURIComponent(emoji)}/@me`)),
        );
      }
    }),
  );

  it.effect("never pings anyone from a question", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const guilds = yield* Guilds;
      yield* guilds.update("200000000000000071", { messageStyle: "classic" });
      const response = yield* handle(command("truth", { guildId: "200000000000000071" }));
      assert.include(textOf(response), '"allowed_mentions":{"parse":[]');
    }),
  );

  it.effect("plays higher or lower only with the person who started it", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const games = yield* HigherLowerGames;
      const discord = yield* FakeDiscord;
      const server = { guildId: "200000000000000081" };
      const started = yield* handle(command("higherlower", server));
      assert.strictEqual(started.type, InteractionResponseType.DeferredChannelMessageWithSource);
      yield* Effect.sleep("3 seconds");
      const shown = [started, ...discord.requests.map(({ body }) => body)];
      const gameId = /(?:higher|lower)_([0-9a-f-]{36})/.exec(textOf(shown))?.[1] ?? "";
      assert.isNotNull(yield* games.find(gameId));
      const stranger = yield* handle(
        press(`higher_${gameId}`, {}, { ...server, userId: "800000000000000009" }),
      );
      assert.strictEqual((yield* games.find(gameId))?.score, 0);
      assert.isTrue(isEphemeral(bodyOf(stranger).flags));
    }),
  );

  it.effect("turns the pages of the guide with the buttons and the menu", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const server = { guildId: "200000000000000301" };
      const titleOf = (value: unknown) => /## ([^\\"]+)/.exec(textOf(value))?.[1];
      const first = yield* handle(command("guide", server));
      assert.strictEqual(titleOf(first), "🚀 Getting started");
      const pages = [first];
      for (const page of ["games", "welcome", "daily", "tips"]) {
        assert.include(customIds(pages.at(-1)), `guide_${page}`);
        pages.push(yield* handle(press(`guide_${page}`, {}, server)));
        assert.strictEqual(
          textOf(yield* handle(press(`guideMenu_${page}`, {}, server))),
          textOf(pages.at(-1)),
        );
      }
      assert.lengthOf(new Set(pages.map(titleOf)), 5);
      for (const page of pages) {
        const ids = customIds(page);
        assert.strictEqual(new Set(ids).size, ids.length);
        assert.notMatch(textOf(page), /\{\w+\}| \| /);
      }
      assert.include(textOf(pages.at(-1)), "guide-example.png");
    }),
  );

  it.effect("counts usage and keeps vote privacy", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const users = yield* Users;
      yield* handle(command("privacy", { guildId: "200000000000000091", userId: "800000000000000077" }));
      const before = (yield* users.find("800000000000000077"))?.votePrivacy ?? false;
      yield* handle(press("privacy", {}, { guildId: "200000000000000091", userId: "800000000000000077" }));
      assert.strictEqual((yield* users.find("800000000000000077"))?.votePrivacy, !before);
    }),
  );

  it.effect("registers valid command names and unique custom ids per message", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      assert.strictEqual(new Set(commands.map(({ data }) => data.name)).size, commands.length);
      const ids = customIds(yield* handle(command("neverhaveiever", { guildId: "200000000000000099" })));
      assert.strictEqual(new Set(ids).size, ids.length);
      assert.isTrue(ids.every((id) => id.length <= 100));
    }),
  );
});
