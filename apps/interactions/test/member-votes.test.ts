import { assert, describe, it, layer } from "@effect/vitest";
import { Guilds, MemberVotes, Users } from "@would-you/database";
import { LANGUAGES } from "@would-you/domain";
import { InteractionContextType, InteractionResponseType } from "discord-api-types/v10";
import { Effect } from "effect";
import { commands } from "../src/commands/index.ts";
import { Interactions } from "../src/services/interactions.ts";
import { planImport } from "../src/utils/question-import.ts";
import { suggestPrefix } from "../src/utils/suggest-prefix.ts";
import { FakeDiscord } from "./support/fake-discord.ts";
import { bodyOf, command, customIds, press, textOf } from "./support/interactions.ts";
import { pickMember } from "./support/pick-member.ts";
import { TestServices } from "./support/services.ts";

const ANNA = "810000000000000001";
const BEN = "810000000000000002";

const voteIdOf = (value: unknown) =>
  customIds(value)
    .find((id) => id.startsWith("votingMember_"))
    ?.replace("votingMember_", "") ?? "";

const standingsOf = Effect.fnUntraced(function* (voteId: string) {
  return (yield* (yield* MemberVotes).standings(voteId, 10)).leaders.map(
    ({ targetId, votes }) => [targetId, votes] as const,
  );
});

const start = Effect.fnUntraced(function* (guildId: string | null) {
  const { handle } = yield* Interactions;
  const question = bodyOf(yield* handle(command("mostlikelyto", { guildId })));
  return { question, voteId: voteIdOf(question) };
});

describe("the most likely to command", () => {
  it("is offered where other people are, but not in direct messages with the bot", () => {
    const registered = commands.find(({ data }) => data.name === "mostlikelyto");
    assert.deepStrictEqual(registered?.data.contexts, [
      InteractionContextType.Guild,
      InteractionContextType.PrivateChannel,
    ]);
  });

  it("accepts custom questions and suggests the start of the sentence", () => {
    const plan = planImport(
      { mostlikelyto: [{ question: "Who's most likely to win?" }] },
      { guildId: "1", existing: [], unlimited: false },
    );
    assert.strictEqual("questions" in plan ? plan.questions[0]?.type : null, "mostlikelyto");
    for (const language of LANGUAGES) {
      const suggestion = suggestPrefix("mostlikelyto", language, "win?") ?? "";
      assert.include(suggestion, " win?");
      assert.isNull(suggestPrefix("mostlikelyto", language, suggestion));
    }
  });
});

layer(TestServices, { timeout: "30 seconds", excludeTestServices: true })("most likely to", (it) => {
  it.effect("counts one vote per person, lets them change it and never pings", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const discord = yield* FakeDiscord;
      const server = { guildId: "200000000000000401" };
      const { question, voteId } = yield* start(server.guildId);

      const voted = yield* handle(pickMember(voteId, { id: ANNA }, server, question as never));
      assert.strictEqual(voted.type, InteractionResponseType.UpdateMessage);
      assert.notInclude(textOf(voted), '"disabled":true');
      yield* Effect.sleep("400 millis");
      const confirmation = discord.requests.at(-1)?.body;
      assert.include(textOf(confirmation), `<@${ANNA}>`);
      assert.deepStrictEqual(confirmation?.allowed_mentions, { parse: [] });

      yield* handle(pickMember(voteId, { id: BEN }, server));
      assert.deepStrictEqual(yield* standingsOf(voteId), [[BEN, 1]]);
      yield* handle(pickMember(voteId, { id: BEN }, { ...server, userId: BEN }));
      yield* handle(pickMember(voteId, { id: ANNA }, { ...server, userId: ANNA }));

      const results = yield* handle(press(`result_${voteId}`, {}, server));
      assert.match(
        textOf(results),
        new RegExp(`1\\.\\*\\* <@${BEN}> • 2 votes \\(67%\\).*<@${ANNA}> • 1 vote `),
      );
      assert.include(textOf(results), '"allowed_mentions":{"parse":[]');
      assert.notInclude(textOf(results), "quickchart");
      const refreshed = yield* handle(press(`result_refresh_${voteId}_overview_0`, {}, server));
      assert.strictEqual(refreshed.type, InteractionResponseType.UpdateMessage);
    }),
  );

  it.effect("turns down bots, people who left and people who can't see the channel", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const server = { guildId: "200000000000000402" };
      const { voteId } = yield* start(server.guildId);
      for (const picked of [
        { id: ANNA, bot: true },
        { id: ANNA, permissions: null },
        { id: ANNA, permissions: "0" },
      ]) {
        const answer = yield* handle(pickMember(voteId, picked, server));
        assert.include(textOf(answer), "You can only vote for people who can see this channel");
      }
      assert.deepStrictEqual(yield* standingsOf(voteId), []);
    }),
  );

  it.effect("keeps people with privacy turned on out of the vote and its results", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const users = yield* Users;
      const server = { guildId: "200000000000000403" };
      const target = "810000000000000033";
      const { voteId } = yield* start(server.guildId);
      yield* handle(pickMember(voteId, { id: target }, server));
      assert.isTrue(yield* users.toggleVotePrivacy(target));

      const results = textOf(yield* handle(press(`result_${voteId}`, {}, server)));
      assert.notInclude(results, target);
      assert.include(results, "Anonymous");
      const answer = yield* handle(pickMember(voteId, { id: target }, { ...server, userId: BEN }));
      assert.include(textOf(answer), "privacy settings");
      assert.deepStrictEqual(yield* standingsOf(voteId), [[target, 1]]);
      yield* users.toggleVotePrivacy(target);
    }),
  );

  it.effect("works in group chats, where Discord sends no members", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const { voteId } = yield* start(null);
      yield* handle(pickMember(voteId, { id: ANNA, permissions: null }, { guildId: null }));
      assert.deepStrictEqual(yield* standingsOf(voteId), [[ANNA, 1]]);
    }),
  );

  it.effect("keeps the vote open after a new question, in embeds and cards", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const guilds = yield* Guilds;
      for (const [guildId, messageStyle] of [
        ["200000000000000404", "embed"],
        ["200000000000000405", "card"],
      ] as const) {
        yield* guilds.update(guildId, { messageStyle });
        const { question, voteId } = yield* start(guildId);
        const replay = yield* handle(press("mostlikelyto", question as never, { guildId }));
        assert.deepStrictEqual(customIds(replay), [`votingMember_${voteId}`, `result_${voteId}`]);
      }
    }),
  );

  it.effect("keeps the vote in the classic style, without the other buttons", () =>
    Effect.gen(function* () {
      const guildId = "200000000000000406";
      yield* (yield* Guilds).update(guildId, { messageStyle: "classic" });
      const { question, voteId } = yield* start(guildId);
      assert.deepStrictEqual(customIds(question), [`votingMember_${voteId}`, `result_${voteId}`]);
    }),
  );
});
