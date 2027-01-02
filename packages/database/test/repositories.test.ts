import { assert, layer } from "@effect/vitest";
import { EMPTY_WELCOME_EMBED, type Question } from "@would-you/domain";
import { eq, sql } from "drizzle-orm";
import { Effect, Layer } from "effect";
import {
  Cooldowns,
  DailyRuns,
  Database,
  GatewayShards,
  GuildQuestions,
  Guilds,
  HigherLowerGames,
  MemberVotes,
  QuestionMessages,
  Questions,
  RepositoriesLive,
  TwoTruthsRounds,
  Users,
  VoterPrivacy,
  Votes,
} from "../src/index.ts";
import {
  higherLowerRounds,
  higherLowerStats,
  memberVoteEntries,
  questionStats,
  twoTruthsGuesses,
  twoTruthsRounds,
  votes as votesTable,
} from "../src/schema/index.ts";
import { TestDatabase } from "../src/testing/index.ts";

const question = (id: string, type: Question["type"] = "truth"): Question => ({
  id,
  type,
  question: `Question ${id}`,
  translations: { de: `Frage ${id}` },
});

layer(RepositoriesLive.pipe(Layer.provideMerge(TestDatabase)), { timeout: "30 seconds" })(
  "repositories",
  (it) => {
    it.effect("creates a server with defaults and keeps patched values", () =>
      Effect.gen(function* () {
        const guilds = yield* Guilds;
        const created = yield* guilds.ensure("1");
        assert.strictEqual(created.replayCooldownMs, 30_000);
        assert.deepStrictEqual(created.dailyQuestionTypes, ["wouldyourather", "wwyd", "neverhaveiever"]);
        assert.deepStrictEqual(created.welcomeEmbed, EMPTY_WELCOME_EMBED);

        const updated = yield* guilds.update("1", {
          dailyExcludedDays: [5, 6],
          dailyQuestionTypes: ["truth"],
          welcomeEmbed: { ...EMPTY_WELCOME_EMBED, title: "Hello", titleUrl: "https://example.com" },
        });
        assert.deepStrictEqual(updated.dailyExcludedDays, [5, 6]);
        assert.deepStrictEqual(updated.dailyQuestionTypes, ["truth"]);
        assert.strictEqual(updated.welcomeEmbed.titleUrl, "https://example.com");
        assert.deepStrictEqual(yield* guilds.find("1"), updated);
        assert.isNull(yield* guilds.find("missing"));
      }),
    );

    it.effect("keeps the later premium end date", () =>
      Effect.gen(function* () {
        const guilds = yield* Guilds;
        const late = new Date("2030-01-01T00:00:00Z");
        const early = new Date("2029-01-01T00:00:00Z");
        yield* guilds.grantPremium("premium", { expiresAt: late, userId: "9" });
        const kept = yield* guilds.grantPremium("premium", { expiresAt: early, userId: null });
        assert.deepStrictEqual(kept.premiumExpiresAt, late);
        assert.strictEqual(kept.premiumUserId, "9");
        yield* guilds.revokePremium("premium");
        assert.isFalse((yield* guilds.ensure("premium")).premium);
      }),
    );

    it.effect("removes questions that are no longer in the list", () =>
      Effect.gen(function* () {
        const questions = yield* Questions;
        const before = yield* questions.count;
        yield* questions.seed([question("keep", "topic"), question("old", "topic")]);
        assert.strictEqual(yield* questions.removeAllExcept(["keep"]), before + 1);
        assert.strictEqual(yield* questions.count, 1);
      }),
    );

    it.effect("draws questions by source and starts over when all were used", () =>
      Effect.gen(function* () {
        const guilds = yield* Guilds;
        const questions = yield* Questions;
        const custom = yield* GuildQuestions;
        yield* guilds.ensure("q");
        yield* questions.seed([question("t1"), question("t2"), question("d1", "dare")]);
        yield* custom.add([{ guildId: "q", id: "c1", type: "truth", question: "Custom" }]);

        const regular = yield* questions.pick({
          type: "truth",
          source: "regular",
          guildId: "q",
          avoidRepeats: false,
        });
        assert.isFalse(regular?.custom);
        const own = yield* questions.pick({
          type: "truth",
          source: "custom",
          guildId: "q",
          avoidRepeats: false,
        });
        assert.strictEqual(own?.id, "c1");
        const fallback = yield* questions.pick({
          type: "dare",
          source: "custom",
          guildId: "q",
          avoidRepeats: false,
        });
        assert.strictEqual(fallback?.id, "d1");

        const mixed = { type: "truth", source: "mixed", guildId: "q", avoidRepeats: true } as const;
        const seen = new Set<string | undefined>();
        for (let index = 0; index < 3; index++) seen.add((yield* questions.pick(mixed))?.id);
        assert.deepStrictEqual(seen, new Set(["t1", "t2", "c1"]));
        assert.isNotNull(yield* questions.pick(mixed));
      }),
    );

    it.effect("moves a vote instead of counting it twice", () =>
      Effect.gen(function* () {
        const votes = yield* Votes;
        yield* votes.create({
          id: "v",
          guildId: null,
          channelId: "1",
          type: "wouldyourather",
          question: "?",
        });
        assert.deepStrictEqual(yield* votes.cast("v", "a", "one"), { one: 1, two: 0 });
        assert.deepStrictEqual(yield* votes.cast("v", "a", "two"), { one: 0, two: 1 });
        const users = yield* Users;
        assert.isTrue(yield* users.toggleVotePrivacy("a"));
        assert.deepStrictEqual(yield* votes.voters("v", "two", { limit: 10, offset: 0 }), [
          { userId: "a", votePrivacy: true },
        ]);
      }),
    );

    it.effect("counts a question across servers and languages and each person once", () =>
      Effect.gen(function* () {
        const db = yield* Database;
        const messages = yield* QuestionMessages;
        const votes = yield* Votes;
        yield* (yield* Questions).seed([question("stats", "wouldyourather")]);
        const send = (id: string, guildId: string | null, language: "en_EN" | "de_DE") =>
          Effect.all([
            votes.create({ id, guildId, channelId: "1", type: "wouldyourather", question: "?" }),
            messages.record({
              id,
              questionId: "stats",
              custom: false,
              type: "wouldyourather",
              language,
              place: guildId === null ? "dm" : "server",
              guildId,
            }),
          ]);
        yield* send("m1", "g1", "en_EN");
        yield* send("m2", "g2", "de_DE");
        yield* send("m3", null, "de_DE");
        yield* votes.cast("m1", "same", "one");
        yield* votes.cast("m2", "same", "one");
        yield* votes.cast("m3", "same", "two");
        yield* votes.cast("m2", "other", "one");

        yield* messages.locate("m1", { channelId: "c", messageId: "d" });
        const later = new Date(Date.now() + 60_000);
        assert.deepStrictEqual(yield* messages.unchecked(later, 5), [
          { id: "m1", channelId: "c", messageId: "d" },
        ]);
        yield* messages.saveReactions("m1", { one: 2, two: 1, total: 4 });
        assert.deepStrictEqual(yield* messages.unchecked(later, 5), []);

        const [stats] = yield* db.select().from(questionStats).where(eq(questionStats.questionId, "stats"));
        assert.deepInclude(stats, {
          sent: 3,
          sentLast30Days: 3,
          servers: 2,
          votesOne: 1,
          votesTwo: 1,
          reactionsOne: 2,
          reactionsTotal: 4,
        });
      }),
    );

    it.effect("makes old voters anonymous and keeps the results", () =>
      Effect.gen(function* () {
        const db = yield* Database;
        const votes = yield* Votes;
        for (const id of ["old", "new"]) {
          yield* votes.create({ id, guildId: null, channelId: "1", type: "wouldyourather", question: "?" });
          yield* votes.cast(id, "voter", "one");
          yield* votes.cast(id, "second", "two");
        }
        yield* db
          .update(votesTable)
          .set({ createdAt: sql`now() - interval '2 years'` })
          .where(eq(votesTable.id, "old"));
        const { forgetBefore } = yield* VoterPrivacy;
        const yearAgo = new Date(Date.now() - 365 * 86_400_000);
        assert.strictEqual(yield* forgetBefore(yearAgo), 2);
        assert.strictEqual(yield* forgetBefore(yearAgo), 0);
        assert.deepStrictEqual(yield* votes.counts("old"), { one: 1, two: 1 });
        const page = { limit: 10, offset: 0 };
        const [old] = yield* votes.voters("old", "one", page);
        assert.match(old?.userId ?? "", /^anonymous:/);
        assert.isTrue(old?.votePrivacy);
        assert.deepStrictEqual(yield* votes.voters("new", "one", page), [
          { userId: "voter", votePrivacy: false },
        ]);
      }),
    );

    it.effect("makes the people of old member votes anonymous and keeps how the votes are spread", () =>
      Effect.gen(function* () {
        const db = yield* Database;
        const memberVotes = yield* MemberVotes;
        const ballots = [
          ["a", "anna"],
          ["b", "anna"],
          ["anna", "anna"],
          ["c", "ben"],
        ] as const;
        for (const id of ["old-members", "new-members"]) {
          yield* (yield* Votes).create({
            id,
            guildId: null,
            channelId: "1",
            type: "mostlikelyto",
            question: "?",
          });
          for (const [userId, targetId] of ballots) yield* memberVotes.cast({ voteId: id, userId, targetId });
        }
        yield* db
          .update(votesTable)
          .set({ createdAt: sql`now() - interval '2 years'` })
          .where(eq(votesTable.id, "old-members"));
        const { forgetBefore } = yield* VoterPrivacy;
        const yearAgo = new Date(Date.now() - 365 * 86_400_000);
        assert.strictEqual(yield* forgetBefore(yearAgo), 8);
        assert.strictEqual(yield* forgetBefore(yearAgo), 0);

        const kept = yield* db
          .select()
          .from(memberVoteEntries)
          .where(eq(memberVoteEntries.voteId, "old-members"));
        for (const { targetId, userId } of kept) {
          assert.match(userId, /^anonymous:/);
          assert.match(targetId, /^anonymous:/);
          assert.notStrictEqual(userId, targetId);
        }
        const old = yield* memberVotes.standings("old-members", 10);
        assert.deepStrictEqual(
          old.leaders.map(({ rank, votePrivacy, votes }) => [rank, votes, votePrivacy]),
          [
            [1, 3, true],
            [2, 1, true],
          ],
        );
        assert.deepStrictEqual(yield* memberVotes.standings("new-members", 1), {
          total: 4,
          leaders: [{ targetId: "anna", votePrivacy: false, votes: 3, rank: 1 }],
        });
      }),
    );

    it.effect("keeps guesses of a round until it is revealed and forgets them soon", () =>
      Effect.gen(function* () {
        const db = yield* Database;
        const rounds = yield* TwoTruthsRounds;
        const users = yield* Users;
        const round = {
          id: "round",
          authorId: "author",
          language: "de_DE",
          lie: 2,
          revealsAt: new Date(Date.now() - 1000),
          revealedAt: null,
        } as const;
        yield* rounds.create(round);
        assert.deepStrictEqual(yield* rounds.find("round"), round);
        assert.strictEqual(yield* rounds.guess("round", "g1", 1), 1);
        assert.strictEqual(yield* rounds.guess("round", "g1", 2), 1);
        assert.strictEqual(yield* rounds.guess("round", "g2", 2), 2);
        assert.strictEqual(yield* rounds.guess("round", "g3", 3), 3);
        assert.isNull(yield* rounds.guess("missing", "g1", 1));
        yield* users.toggleVotePrivacy("g2");

        assert.deepStrictEqual(yield* rounds.due(new Date(), 10), []);
        yield* rounds.locate("round", { channelId: "c", messageId: "m" });
        assert.deepStrictEqual(yield* rounds.due(new Date(), 10), [
          { id: "round", channelId: "c", messageId: "m" },
        ]);

        const result = { guesses: [0, 2, 1] as const, winnerIds: ["g1"] };
        assert.deepStrictEqual(yield* rounds.reveal(round), result);
        assert.deepStrictEqual(yield* rounds.reveal(round), result);
        assert.isNull(yield* rounds.guess("round", "g4", 1));
        yield* rounds.forgetMessage("round");
        assert.deepStrictEqual(yield* rounds.due(new Date(), 10), []);

        yield* rounds.create({ ...round, id: "open" });
        yield* rounds.create({ ...round, id: "abandoned" });
        yield* rounds.removeOld;
        assert.isNotNull(yield* rounds.find("round"));
        yield* db
          .update(twoTruthsRounds)
          .set({ revealedAt: sql`now() - interval '25 hours'` })
          .where(eq(twoTruthsRounds.id, "round"));
        yield* db
          .update(twoTruthsRounds)
          .set({ createdAt: sql`now() - interval '8 days'` })
          .where(eq(twoTruthsRounds.id, "abandoned"));
        yield* rounds.removeOld;
        assert.isNull(yield* rounds.find("round"));
        assert.isNull(yield* rounds.find("abandoned"));
        assert.isNotNull(yield* rounds.find("open"));
        assert.isEmpty(yield* db.select().from(twoTruthsGuesses));
      }),
    );

    it.effect("counts usage and ranks scores", () =>
      Effect.gen(function* () {
        const guilds = yield* Guilds;
        const users = yield* Users;
        yield* guilds.ensure("s");
        yield* users.countUse("u1", "wwyd", "commandUses");
        yield* users.countUse("u1", "wwyd", "commandUses");
        yield* users.recordScore("u1", "s", 4);
        yield* users.recordScore("u1", "s", 2);
        yield* users.recordScore("u2", "s", 4);
        yield* users.recordScore("u3", "s", 1);
        const board = yield* users.leaderboard("s", { limit: 10, offset: 0 });
        assert.strictEqual(board.total, 3);
        assert.deepStrictEqual(
          board.rows.map(({ rank, score }) => [rank, score]),
          [
            [1, 4],
            [1, 4],
            [3, 1],
          ],
        );
      }),
    );

    it.effect("accepts only one answer for each round of higher or lower", () =>
      Effect.gen(function* () {
        const games = yield* HigherLowerGames;
        yield* games.create({
          id: "g",
          creatorId: "1",
          guildId: null,
          score: 0,
          currentItemId: "b",
          previousItemIds: ["a"],
          finished: false,
        });
        assert.isTrue(yield* games.advance("g", 0, "c", { guess: "higher", correct: true }));
        assert.isFalse(yield* games.advance("g", 0, "d", { guess: "lower", correct: false }));
        const game = yield* games.find("g");
        assert.deepStrictEqual(game?.previousItemIds, ["a", "b"]);
        assert.strictEqual(game?.score, 1);

        assert.isTrue(yield* games.finish("g", 1, { guess: "lower", correct: false }));
        const db = yield* Database;
        const rounds = yield* db
          .select()
          .from(higherLowerRounds)
          .where(eq(higherLowerRounds.gameId, "g"))
          .orderBy(higherLowerRounds.round);
        assert.deepStrictEqual(
          rounds.map(({ correct, currentItemId, guess, previousItemId }) => [
            previousItemId,
            currentItemId,
            guess,
            correct,
          ]),
          [
            ["a", "b", "higher", true],
            ["b", "c", "lower", false],
          ],
        );
        const [stats] = yield* db.select().from(higherLowerStats).where(eq(higherLowerStats.itemId, "c"));
        assert.deepInclude(stats, { shown: 1, answered: 1, guessedLower: 1, correct: 0, correctRate: 0 });
      }),
    );

    it.effect("runs cooldowns and sums the shard counts", () =>
      Effect.gen(function* () {
        const cooldowns = yield* Cooldowns;
        assert.isNull(yield* cooldowns.start("k", 60_000));
        assert.instanceOf(yield* cooldowns.start("k", 60_000), Date);
        const shards = yield* GatewayShards;
        const shard = { status: "Ready", ping: 1, memberCount: 5, featuredGuilds: [] };
        yield* shards.report(2, [
          { ...shard, shardId: 0, guildCount: 3 },
          { ...shard, shardId: 1, guildCount: 4 },
        ]);
        yield* shards.setGuildCount(1, 5);
        assert.strictEqual(yield* shards.guildCount, 8);
      }),
    );

    it.effect("claims each daily message once, in the server's own time zone", () =>
      Effect.gen(function* () {
        const guilds = yield* Guilds;
        const runs = yield* DailyRuns;
        const daily = { dailyEnabled: true, dailyChannelId: "1" } as const;
        yield* guilds.update("berlin", { ...daily, dailyTimezone: "Europe/Berlin", dailyTime: "12:00" });
        yield* guilds.update("late", { ...daily, dailyTimezone: "Europe/Berlin", dailyTime: "23:59" });
        yield* guilds.update("dst", { ...daily, dailyTimezone: "America/New_York", dailyTime: "02:30" });
        yield* guilds.update("off", {
          ...daily,
          dailyTimezone: "UTC",
          dailyTime: "11:00",
          dailyExcludedDays: [0],
        });

        const noon = new Date("2027-01-04T11:00:20Z");
        assert.strictEqual((yield* runs.claimDue(noon, new Date("2027-01-04T11:00:10Z"))).length, 0);
        const due = yield* runs.claimDue(noon);
        assert.deepStrictEqual(
          due.map(({ guildId, localDate }) => [guildId, localDate]),
          [["berlin", "2027-01-04"]],
        );
        assert.strictEqual((yield* runs.claimDue(noon)).length, 1);
        yield* runs.markQueued(due);
        assert.strictEqual((yield* runs.claimDue(noon)).length, 0);

        const pastMidnight = yield* runs.claimDue(new Date("2027-01-04T23:01:00Z"));
        assert.deepStrictEqual(
          pastMidnight.map(({ guildId, localDate }) => [guildId, localDate]),
          [["late", "2027-01-04"]],
        );
        const spring = yield* runs.claimDue(new Date("2027-03-14T07:31:00Z"));
        assert.deepStrictEqual(
          spring.map(({ guildId, localDate }) => [guildId, localDate]),
          [["dst", "2027-03-14"]],
        );
      }),
    );
  },
);
