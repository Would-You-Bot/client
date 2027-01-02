import { assert, describe, it, layer } from "@effect/vitest";
import { Votes } from "@would-you/database";
import { InteractionResponseType, MessageFlags } from "discord-api-types/v10";
import { Effect } from "effect";
import { components, modals } from "../src/components/index.ts";
import { Interactions } from "../src/services/interactions.ts";
import { createFinder } from "../src/utils/find-handler.ts";
import { OLD_CUSTOM_IDS } from "./fixtures/old-custom-ids.ts";
import { FakeDiscord } from "./support/fake-discord.ts";
import { bodyOf, command, press, textOf } from "./support/interactions.ts";
import { TestServices } from "./support/services.ts";

const findComponent = createFinder(components);
const findModal = createFinder(modals);

const button = (custom_id: string, label: string, disabled = false) => ({
  type: 2,
  style: 1,
  custom_id,
  label,
  disabled,
});

const questionRows = (voteId: string) => [
  {
    type: 1,
    components: [
      button(`result_${voteId}`, "Results", true),
      button(`voting_${voteId}_wouldyourather_0`, "1"),
      button(`voting_${voteId}_wouldyourather_1`, "2"),
    ],
  },
  { type: 1, components: [button("wouldyourather", "New Question")] },
];

const embedMessage = (voteId: string) =>
  ({ embeds: [{ description: "Would you rather fly or swim?" }], components: questionRows(voteId) }) as never;

const cardMessage = (voteId: string) =>
  ({
    flags: MessageFlags.IsComponentsV2,
    components: [
      {
        type: 17,
        accent_color: 1,
        components: [{ type: 10, content: "**Would you rather fly or swim?**" }, ...questionRows(voteId)],
      },
    ],
  }) as never;

describe("buttons on messages from the old bot", () => {
  it.each(OLD_CUSTOM_IDS)("%s still has a handler", (customId) => {
    assert.isNotNull(findComponent(customId) ?? findModal(customId));
  });
});

layer(TestServices, { timeout: "30 seconds", excludeTestServices: true })("old messages", (it) => {
  it.effect.each([
    ["an embed", embedMessage, false],
    ["a components card", cardMessage, true],
  ] as const)("keep voting and replaying on %s", ([, message, isCard]) =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const discord = yield* FakeDiscord;
      const votes = yield* Votes;
      const voteId = crypto.randomUUID();
      const guildId = isCard ? "200000000000000011" : "200000000000000012";
      yield* votes.create({
        id: voteId,
        guildId,
        channelId: "1",
        type: "wouldyourather",
        question: "Fly or swim?",
      });

      const voted = yield* handle(press(`voting_${voteId}_wouldyourather_0`, message(voteId), { guildId }));
      assert.strictEqual(voted.type, InteractionResponseType.UpdateMessage);
      assert.include(textOf(voted), `"custom_id":"result_${voteId}"`);
      assert.notInclude(textOf(voted), '"disabled":true');
      assert.strictEqual(textOf(voted).includes("Would you rather fly or swim?"), isCard);
      yield* Effect.sleep("400 millis");
      assert.include(textOf(discord.requests.at(-1)?.body), "Option 1");

      const results = yield* handle(press(`result_${voteId}`, message(voteId), { guildId }));
      assert.include(textOf(results), "1 vote (100%)");

      const refreshed = yield* handle(press(`result_refresh_${voteId}_op_one_0`, {}, { guildId }));
      assert.strictEqual(refreshed.type, InteractionResponseType.UpdateMessage);
      assert.include(textOf(refreshed), "<@800000000000000001>");

      const replay = yield* handle(press("wouldyourather", message(voteId), { guildId }));
      yield* Effect.sleep("400 millis");
      assert.notInclude(textOf(replay), "went wrong");
      const fresh = [bodyOf(replay), ...discord.requests.slice(-3).map(({ body }) => body)];
      assert.include(textOf(fresh), "Type: Would You Rather");
    }),
  );

  it.effect("tells people to start again when a paginator from before the update is used", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      assert.include(textOf(yield* handle(press("paginateNext"))), "use the command again");
      assert.include(textOf(yield* handle(command("removed-command"))), "no longer exists");
    }),
  );
});
