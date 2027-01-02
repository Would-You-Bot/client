import { assert, describe, it, layer } from "@effect/vitest";
import { Database, QuestionMessages, Questions, Votes } from "@would-you/database";
import { questionImports, questionMessages, questionStats, votes } from "@would-you/database/schema";
import { TestDatabase } from "@would-you/database/testing";
import type { Question } from "@would-you/domain";
import { eq } from "drizzle-orm";
import { Effect, Fiber, Layer, Redacted } from "effect";
import { TestClock } from "effect/testing";
import { afterEach, vi } from "vitest";
import { DiscordConfig } from "../src/config/discord-config.ts";
import { PAGE_SIZE } from "../src/constants/question-import.ts";
import { DiscordUnavailable } from "../src/errors/discord-errors.ts";
import type { DiscordMessage } from "../src/schemas/discord-message.ts";
import { DiscordHistory } from "../src/services/discord-history.ts";
import { VotedMessages } from "../src/services/voted-messages.ts";
import { importQuestions } from "../src/steps/import-questions.ts";
import { findQuestions, snowflakeAt, timeOf, votesAfterPage } from "../src/utils/old-question-messages.ts";

const START = Date.parse("2026-03-01T12:00:00Z");
const question: Question = {
  id: "q1",
  type: "wouldyourather",
  question: "Would you rather fly or swim?",
  translations: { de: "Würdest du lieber fliegen oder schwimmen?" },
};
const questions = new Map([[question.id, question]]);

const message = (
  voteId: string,
  time: number,
  text = question.question,
  questionId = "q1",
): DiscordMessage => ({
  id: snowflakeAt(time),
  components: [{ type: 1, components: [{ type: 2, custom_id: `voting_${voteId}_wouldyourather_0` }] }],
  embeds: [
    { description: text, footer: { text: `Requested by a | b | Type: WOULDYOURATHER | ID: ${questionId}` } },
  ],
});
const vote = (id: string, time: number) => ({ id, sentAt: new Date(time), language: null });

describe("old question messages", () => {
  it("turns times into message ids and back", () => {
    assert.strictEqual(timeOf(snowflakeAt(START)), START);
  });

  it("matches votes to questions by the id in the footer", () => {
    const messages = [
      message("a", START),
      message("b", START, "**Würdest du lieber** fliegen oder schwimmen?"),
      message("c", START, question.question, "custom"),
    ];
    const found = findQuestions(
      messages,
      ["a", "b", "c", "d"].map((id) => vote(id, START)),
      questions,
    );
    assert.deepStrictEqual(
      found.map(({ language, vote }) => [vote.id, language]),
      [
        ["a", "en_EN"],
        ["b", "de_DE"],
      ],
    );
  });

  it("continues after a full page and always moves on", () => {
    const page = Array.from({ length: PAGE_SIZE }, (_, index) => message(`m${index}`, START + index * 1000));
    const late = vote("late", START + 500_000);
    assert.deepStrictEqual(votesAfterPage(page, [vote("m1", START), vote("gone", START), late]), [late]);
    assert.deepStrictEqual(votesAfterPage(page.slice(1), [late]), []);
    assert.deepStrictEqual(votesAfterPage(page, [late]), []);
  });
});

const HistoryLive = DiscordHistory.layer.pipe(
  Layer.provide(
    Layer.succeed(DiscordConfig, DiscordConfig.of({ token: Redacted.make("t"), apiUrl: "http://discord" })),
  ),
);

describe("requests to Discord", () => {
  afterEach(() => void vi.unstubAllGlobals());
  const answer = (status: number, headers: Record<string, string> = {}) =>
    new Response(status === 200 ? "[]" : "{}", { status, headers });

  it.effect("are never sent faster than five per second", () =>
    Effect.gen(function* () {
      const fetched = vi.fn(async () => answer(200));
      vi.stubGlobal("fetch", fetched);
      const history = yield* DiscordHistory;
      const all = yield* Effect.forEach(Array.from({ length: 20 }), () => history.after("1", "2"), {
        concurrency: 20,
      }).pipe(Effect.forkChild);
      for (let step = 0; step < 10; step += 1) yield* TestClock.adjust("100 millis");
      assert.isAtMost(fetched.mock.calls.length, 6);
      for (let step = 0; step < 40; step += 1) yield* TestClock.adjust("100 millis");
      yield* Fiber.join(all);
      assert.strictEqual(fetched.mock.calls.length, 20);
    }).pipe(Effect.provide(HistoryLive)),
  );

  it.effect("wait a minute after a rate limit and stop for good after five", () =>
    Effect.gen(function* () {
      const fetched = vi.fn(async () => answer(429, { "retry-after": "1" }));
      vi.stubGlobal("fetch", fetched);
      const history = yield* DiscordHistory;
      const first = yield* Effect.flip(history.after("1", "2")).pipe(Effect.forkChild);
      yield* TestClock.adjust("50 seconds");
      assert.strictEqual(fetched.mock.calls.length, 1);
      yield* TestClock.adjust("5 minutes");
      assert.strictEqual((yield* Fiber.join(first))._tag, "DiscordUnavailable");
      const second = yield* Effect.flip(history.after("1", "2")).pipe(Effect.forkChild);
      yield* TestClock.adjust("5 minutes");
      assert.strictEqual((yield* Fiber.join(second))._tag, "DiscordStopped");
      assert.strictEqual(fetched.mock.calls.length, 5);
    }).pipe(Effect.provide(HistoryLive)),
  );

  it.effect("accept a lost channel but not a timeout as an answer", () =>
    Effect.gen(function* () {
      const history = yield* DiscordHistory;
      vi.stubGlobal("fetch", async () => answer(403));
      assert.deepStrictEqual(yield* history.after("1", "2"), { status: 403, messages: [] });
      vi.stubGlobal("fetch", async () => answer(408));
      const failed = yield* Effect.flip(history.after("1", "2")).pipe(Effect.forkChild);
      yield* TestClock.adjust("1 minute");
      assert.strictEqual((yield* Fiber.join(failed))._tag, "DiscordUnavailable");
    }).pipe(Effect.provide(HistoryLive)),
  );
});

const requested: Array<string> = [];
const FakeHistory = Layer.succeed(
  DiscordHistory,
  DiscordHistory.of({
    after: (channelId) => {
      requested.push(channelId);
      if (channelId === "busy") return Effect.fail(new DiscordUnavailable({ message: "No answer" }));
      return Effect.succeed(
        channelId === "lost"
          ? { status: 404, messages: [] }
          : { status: 200, messages: [message("v1", START)] },
      );
    },
  }),
);
const ImportTest = Layer.mergeAll(
  VotedMessages.layer,
  FakeHistory,
  Votes.layer,
  Questions.layer,
  QuestionMessages.layer,
).pipe(Layer.provideMerge(TestDatabase));

layer(ImportTest, { timeout: "30 seconds", excludeTestServices: true })("question import", (it) => {
  it.effect("adds old votes without counting the messages as sent, and continues where it stopped", () =>
    Effect.gen(function* () {
      const db = yield* Database;
      const voting = yield* Votes;
      yield* (yield* Questions).seed([question]);
      const create = (id: string, guildId: string | null, channelId: string) =>
        voting.create({ id, guildId, channelId, type: "wouldyourather", question: "?" });
      yield* create("v1", "g", "open");
      yield* create("v2", "g", "open");
      yield* create("v3", "g", "lost");
      yield* create("v4", null, "direct");
      yield* create("v5", "g", "busy");
      yield* create("unvoted", "g", "quiet");
      for (const id of ["v1", "v2", "v3", "v4", "v5"]) yield* voting.cast(id, "user", "two");
      yield* db.update(votes).set({ createdAt: new Date(START) });

      yield* importQuestions;
      yield* importQuestions;

      assert.deepStrictEqual(requested.toSorted(), ["busy", "busy", "lost", "open"]);
      const rows = yield* db.select().from(questionMessages);
      assert.strictEqual(rows.length, 1);
      assert.deepInclude(rows[0], {
        id: "v1",
        questionId: "q1",
        imported: true,
        place: "server",
        channelId: null,
        messageId: null,
        sentAt: new Date(START),
      });
      const [stats] = yield* db.select().from(questionStats).where(eq(questionStats.questionId, "q1"));
      assert.deepInclude(stats, { sent: 0, sentLast30Days: 0, votesOne: 0, votesTwo: 1 });
      const imports = yield* db.select().from(questionImports).orderBy(questionImports.channelId);
      assert.deepStrictEqual(
        imports.map(({ channelId, found, missing, status }) => [channelId, status, found, missing]),
        [
          ["lost", 404, 0, 1],
          ["open", 200, 1, 1],
        ],
      );
    }),
  );
});
