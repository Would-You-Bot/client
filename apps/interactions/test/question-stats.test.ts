import { assert, layer } from "@effect/vitest";
import { Database, Guilds, QuestionMessages, Votes } from "@would-you/database";
import { questionMessages } from "@would-you/database/schema";
import { eq, sql } from "drizzle-orm";
import { Effect } from "effect";
import { Interactions } from "../src/services/interactions.ts";
import { QuestionReactions } from "../src/services/question-reactions.ts";
import { bodyOf, command, customIds, press, textOf } from "./support/interactions.ts";
import { TestServices } from "./support/services.ts";

const voteIdOf = (value: unknown) =>
  customIds(value)
    .find((id) => id.startsWith("voting_"))
    ?.split("_")[1] ?? "";

layer(TestServices, { timeout: "30 seconds", excludeTestServices: true })("question stats", (it) => {
  it.effect("count questions in servers and direct messages", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const db = yield* Database;
      const inServer = voteIdOf(yield* handle(command("wouldyourather", { guildId: "200000000000000201" })));
      const direct = voteIdOf(
        yield* handle(command("wouldyourather", { guildId: null, userId: "800000000000000201" })),
      );
      const rows = yield* db
        .select({ id: questionMessages.id, place: questionMessages.place, guildId: questionMessages.guildId })
        .from(questionMessages);
      assert.deepInclude(rows, { id: inServer, place: "server", guildId: "200000000000000201" });
      assert.deepInclude(rows, { id: direct, place: "dm", guildId: null });
    }),
  );

  it.effect("show how many players everywhere picked the same", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const votes = yield* Votes;
      const first = voteIdOf(yield* handle(command("neverhaveiever", { guildId: "200000000000000202" })));
      const second = voteIdOf(yield* handle(command("neverhaveiever", { guildId: "200000000000000203" })));
      for (const voter of ["1", "2", "3"]) yield* votes.cast(first, voter, "two");
      yield* votes.cast(second, "3", "two");
      const vote = (userId: string) =>
        handle(press(`voting_${second}_neverhaveiever_0`, {}, { guildId: "200000000000000203", userId }));
      assert.notInclude(textOf(bodyOf(yield* vote("800000000000000202"))), "of all players");
      assert.include(
        textOf(bodyOf(yield* vote("800000000000000203"))),
        "**40%** of all players picked the same as you (5 votes everywhere)",
      );
    }),
  );

  it.effect("read the reactions of classic questions a day later, without the bot's own", () =>
    Effect.gen(function* () {
      const { handle } = yield* Interactions;
      const db = yield* Database;
      const guildId = "200000000000000204";
      yield* (yield* Guilds).update(guildId, { messageStyle: "classic" });
      yield* handle(command("neverhaveiever", { guildId }));
      yield* Effect.sleep("600 millis");
      const { collect } = yield* QuestionReactions;
      const ours = eq(questionMessages.guildId, guildId);
      yield* collect;
      assert.isNull((yield* db.select().from(questionMessages).where(ours))[0]?.reactionsCheckedAt);
      yield* db.update(questionMessages).set({ sentAt: sql`now() - interval '25 hours'` }).where(ours);
      yield* collect;
      assert.deepInclude((yield* db.select().from(questionMessages).where(ours))[0], {
        reactionsOne: 3,
        reactionsTwo: 1,
        reactionsTotal: 9,
      });
      assert.deepStrictEqual(yield* (yield* QuestionMessages).unchecked(new Date(), 10), []);
    }),
  );
});
