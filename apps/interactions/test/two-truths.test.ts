import { assert, describe, it, layer } from "@effect/vitest";
import { Database, Guilds, TwoTruthsRounds } from "@would-you/database";
import { twoTruthsRounds } from "@would-you/database/schema";
import type { Language } from "@would-you/domain";
import {
  type APIInteractionResponse,
  InteractionContextType,
  InteractionResponseType,
  MessageFlags,
} from "discord-api-types/v10";
import { eq, sql } from "drizzle-orm";
import { Effect } from "effect";
import { commands } from "../src/commands/index.ts";
import { Interactions } from "../src/services/interactions.ts";
import { TwoTruthsReveals } from "../src/services/two-truths-reveals.ts";
import { cleanStatement, escapeStatement, statementProblem } from "../src/utils/two-truths.ts";
import { FakeDiscord } from "./support/fake-discord.ts";
import { bodyOf, command, customIds, press, submit, textOf } from "./support/interactions.ts";
import { TestServices } from "./support/services.ts";

const AUTHOR = "800000000000000001";
const FRIEND = "800000000000000002";
const STATEMENTS = { truthOne: "I met *the* pope", truthTwo: "I can't swim", lie: "[Free](x) @everyone" };

const interactionUser = { id: AUTHOR, username: "player", avatar: null };
const messageOf = (response: APIInteractionResponse, id = "500000000000000001") =>
  ({
    flags: 0,
    embeds: [],
    components: [],
    ...bodyOf(response),
    id,
    interaction_metadata: { user: interactionUser },
  }) as never;
const roundIdOf = (response: APIInteractionResponse) =>
  customIds(response)
    .find((id) => id.startsWith("twotruths_reveal_"))
    ?.slice("twotruths_reveal_".length) ?? "";
const isEphemeral = (response: APIInteractionResponse) =>
  ((bodyOf(response).flags ?? 0) & MessageFlags.Ephemeral) !== 0;

describe("statements", () => {
  it("lose hidden characters, line breaks and Markdown", () => {
    assert.strictEqual(cleanStatement("  a\u202E\n b\u200B "), "a b");
    assert.strictEqual(escapeStatement("**[a](b)** <@1>"), "\\*\\*\\[a\\]\\(b\\)\\*\\* \\<@1\\>");
  });

  it("have to be different and without links", () => {
    assert.strictEqual(statementProblem(["I swim", "i swim!", "x"]), "TwoTruths.error.different");
    assert.strictEqual(statementProblem(["a", "", "b"]), "TwoTruths.error.different");
    assert.isNull(statementProblem(["🍕", "🍔", "I run. Fast"]));
    for (const link of ["https://a.b", "discord.gg/abc", "www.a.b"]) {
      assert.strictEqual(statementProblem(["a", "b", link]), "TwoTruths.error.links");
    }
  });
});

layer(TestServices, { timeout: "30 seconds", excludeTestServices: true })("two truths and a lie", (it) => {
  it("is not offered in the direct messages of the bot, where nobody could guess", () => {
    const contexts = commands.find(({ data }) => data.name === "twotruths")?.data.contexts;
    assert.deepStrictEqual(contexts, [InteractionContextType.Guild, InteractionContextType.PrivateChannel]);
  });

  it.effect.each(["embed", "card"] as const)("plays a whole round as %s", (messageStyle) =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const rounds = yield* TwoTruthsRounds;
      const discord = yield* FakeDiscord;
      const server = { guildId: messageStyle === "card" ? "200000000000000401" : "200000000000000402" };
      yield* (yield* Guilds).update(server.guildId, { messageStyle });

      const form = yield* handle(command("twotruths", server));
      assert.strictEqual(form.type, InteractionResponseType.Modal);
      const opened = yield* handle(submit("twotruths", STATEMENTS, server));
      const id = roundIdOf(opened);
      const round = yield* rounds.find(id);
      const lie = round?.lie ?? 1;
      assert.include(textOf(opened), "Written by player");
      assert.include(textOf(opened), '"allowed_mentions":{"parse":[]');
      assert.include(textOf(opened), "\\\\[Free\\\\]");
      assert.include(textOf(opened), `<@${AUTHOR}>`);
      assert.notMatch(textOf(opened), /"lie"|truthOne/);

      const friend = { ...server, userId: FRIEND };
      const own = yield* handle(press(`twotruths_guess_${id}_1`, messageOf(opened), server));
      assert.isTrue(isEphemeral(own));
      const early = yield* handle(press(`twotruths_reveal_${id}`, messageOf(opened), friend));
      assert.isTrue(isEphemeral(early));

      const wrong = lie === 1 ? 2 : 1;
      const guessed = yield* handle(press(`twotruths_guess_${id}_${wrong}`, messageOf(opened), friend));
      assert.include(textOf(guessed), "Guesses: 1 ");
      const changed = yield* handle(press(`twotruths_guess_${id}_${lie}`, messageOf(guessed), friend));
      assert.strictEqual(textOf(changed), textOf(guessed));
      yield* Effect.sleep("400 millis");
      assert.include(textOf(discord.requests), `You guessed number **${lie}**`);

      const revealed = yield* handle(press(`twotruths_reveal_${id}`, messageOf(changed), server));
      assert.strictEqual(revealed.type, InteractionResponseType.UpdateMessage);
      assert.include(textOf(revealed), `Number **${lie}** is the lie!`);
      assert.include(textOf(revealed), `**Guessed right:** <@${FRIEND}>`);
      assert.include(textOf(revealed), "**Fooled:** 0");
      assert.include(textOf(revealed), "Written by player");
      assert.deepStrictEqual(customIds(revealed), ["twotruths"]);

      const late = yield* handle(press(`twotruths_guess_${id}_1`, messageOf(changed), friend));
      assert.strictEqual(textOf(late), textOf(revealed));
      const next = yield* handle(press("twotruths", messageOf(revealed), friend));
      assert.strictEqual(next.type, InteractionResponseType.Modal);
    }),
  );

  it.effect("keeps the language of the round in a group chat and lets anyone reveal it after a day", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const db = yield* Database;
      const author = { guildId: null, userId: AUTHOR };
      const friend = { guildId: null, userId: FRIEND };
      const language = (value: Language, user: object) =>
        db.execute(
          sql`INSERT INTO users (user_id, language) VALUES (${(user as typeof author).userId}, ${value}) ON CONFLICT (user_id) DO UPDATE SET language = ${value}`,
        );
      yield* language("de_DE", author);
      yield* language("fr_FR", friend);
      const opened = yield* handle(submit("twotruths", STATEMENTS, author));
      const id = roundIdOf(opened);
      const guessed = yield* handle(press(`twotruths_guess_${id}_1`, messageOf(opened), friend));
      assert.include(textOf(guessed), "Welche ist gelogen?");
      const early = yield* handle(press(`twotruths_reveal_${id}`, messageOf(guessed), friend));
      assert.include(textOf(early), "Pour l'instant");
      yield* db.update(twoTruthsRounds).set({ revealsAt: new Date() }).where(eq(twoTruthsRounds.id, id));
      const revealed = yield* handle(press(`twotruths_reveal_${id}`, messageOf(guessed), friend));
      assert.include(textOf(revealed), "ist gelogen!");
      yield* language("en_EN", author);
      yield* language("en_EN", friend);
    }),
  );

  it.effect("reveals rounds in servers by itself and forgets deleted messages", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const db = yield* Database;
      const discord = yield* FakeDiscord;
      const rounds = yield* TwoTruthsRounds;
      const { revealDue } = yield* TwoTruthsReveals;
      const open = Effect.fnUntraced(function* (messageId: string) {
        const opened = yield* handle(submit("twotruths", STATEMENTS, { guildId: "200000000000000403" }));
        yield* Effect.sleep("500 millis");
        const id = roundIdOf(opened);
        assert.strictEqual(
          (yield* db.select().from(twoTruthsRounds).where(eq(twoTruthsRounds.id, id)))[0]?.messageId,
          "500000000000000001",
        );
        yield* db
          .update(twoTruthsRounds)
          .set({ messageId, revealsAt: sql`now() - interval '1 minute'` })
          .where(eq(twoTruthsRounds.id, id));
        discord.messages.set(`GET messages/${messageId}`, messageOf(opened, messageId));
        return id;
      });
      const shown = yield* open("500000000000000411");
      const deleted = yield* open("500000000000000412");
      discord.failures.set(/GET .*500000000000000412$/, { status: 404, code: 10008 });
      yield* revealDue;
      discord.failures.clear();
      const edits = discord.requests.filter(({ method }) => method === "PATCH");
      assert.isTrue(edits.at(-1)?.path.endsWith("/messages/500000000000000411"));
      assert.include(textOf(edits.at(-1)?.body), "Nobody guessed.");
      assert.isNotNull((yield* rounds.find(shown))?.revealedAt);
      assert.isNull(yield* rounds.find(deleted));
      assert.deepStrictEqual(yield* rounds.due(new Date(), 10), []);
    }),
  );

  it.effect("gives up a round that only its author can see", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const discord = yield* FakeDiscord;
      discord.messages.set("GET messages/@original", { id: "1", channel_id: "1", flags: 64 });
      const opened = yield* handle(submit("twotruths", STATEMENTS, { guildId: null }));
      yield* Effect.sleep("600 millis");
      discord.messages.clear();
      assert.isNull(yield* (yield* TwoTruthsRounds).find(roundIdOf(opened)));
      assert.include(textOf(discord.requests.at(-1)?.body), "Only you can see this round");
    }),
  );

  it.effect("refuses players without permission, servers that turned it off and bad statements", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const guilds = yield* Guilds;
      const server = { guildId: "200000000000000404" };
      const muted = yield* handle(submit("twotruths", STATEMENTS, { ...server, permissions: "0" }));
      assert.include(textOf(muted), "permission to send messages");
      const same = yield* handle(submit("twotruths", { ...STATEMENTS, lie: "I can't swim." }, server));
      assert.include(textOf(same), "three different statements");
      assert.include(textOf(same), "the\\\\* pope");

      assert.include(textOf(yield* handle(press("twoTruths", {}, server))), ":x:");
      assert.isFalse((yield* guilds.ensure(server.guildId)).twoTruthsEnabled);
      for (const interaction of [
        command("twotruths", server),
        press("twotruths", {}, server),
        submit("twotruths", STATEMENTS, server),
      ]) {
        const refused = yield* handle(interaction);
        assert.include(textOf(refused), "turned off in this server");
        assert.isTrue(isEphemeral(refused));
      }
    }),
  );
});
