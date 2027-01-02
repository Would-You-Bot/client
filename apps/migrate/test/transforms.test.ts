import { createCipheriv, pbkdf2Sync, randomBytes } from "node:crypto";
import { assert, describe, it } from "@effect/vitest";
import { Cause } from "effect";
import { ObjectId } from "mongodb";
import { transformGuild } from "../src/transforms/guild.ts";
import { transformHigherLowerGame } from "../src/transforms/higher-lower-game.ts";
import { transformQuestion } from "../src/transforms/question.ts";
import { transformUsedQuestions } from "../src/transforms/used-questions.ts";
import { transformUser } from "../src/transforms/user.ts";
import { transformVote } from "../src/transforms/vote.ts";
import { transformWebhooks } from "../src/transforms/webhooks.ts";
import { describeError, rootCause } from "../src/utils/root-cause.ts";

const encrypt = (token: string, secret: string) => {
  const salt = randomBytes(64);
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-256-gcm", pbkdf2Sync(secret, salt, 100_000, 32, "sha512"), iv);
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([salt, iv, cipher.getAuthTag(), data]).toString("hex");
};

describe("servers", () => {
  it("fills every missing field of an almost empty document", () => {
    const _id = new ObjectId();
    const { notes, rows } = transformGuild({ _id, guildID: "1" });
    const guild = rows.guilds?.[0];
    assert.isDefined(guild);
    for (const [column, value] of Object.entries(guild)) assert.isDefined(value, column);
    assert.deepInclude(guild, {
      guildId: "1",
      language: "en_EN",
      dailyEnabled: false,
      dailyTime: "12:00",
      dailyTimezone: "America/Chicago",
      replayEnabled: true,
      replayCooldownMs: 30_000,
      questionMode: "mixed",
      premium: false,
      createdAt: _id.getTimestamp(),
    });
    assert.isAbove(guild.dailyQuestionTypes?.length ?? 0, 0);
    assert.isTrue(notes.every(({ kind }) => kind === "filled"));
  });

  it("repairs values the new tables would refuse", () => {
    const { rows } = transformGuild({
      guildID: "1",
      language: "en_US",
      dailyInterval: "24:00",
      dailyTimezone: "america/new_york",
      commandType: "User",
      replayCooldown: "-5",
      excludedDays: [0, "6", 9, 0, null],
      welcomeMessage: "  ",
    });
    assert.deepInclude(rows.guilds?.[0], {
      language: "en_EN",
      dailyTime: "00:00",
      dailyTimezone: "America/New_York",
      commandType: "Guild",
      replayCooldownMs: 0,
      dailyExcludedDays: [0, 6],
      welcomeMessage: null,
    });
  });

  it("gives premium back to servers that renewed after the old bot had already ended it", () => {
    const premiumExpiration = new Date("2027-01-21T00:00:00Z");
    const renewed = transformGuild({ guildID: "1", premium: 0, premiumExpiration });
    const ended = transformGuild({ guildID: "2", premium: 0, premiumExpiration: null });
    assert.deepInclude(renewed.rows.guilds?.[0], { premium: true, premiumExpiresAt: premiumExpiration });
    assert.isFalse(ended.rows.guilds?.[0]?.premium);
  });

  it("keeps questions that share an id and reports what cannot be kept", () => {
    const { notes, rows } = transformGuild({
      guildID: "1",
      customMessages: [
        { id: "a", question: "First?", type: "truth" },
        { id: "a", question: "Second?", type: "dare" },
        { id: "b", question: "Third?", type: "useless" },
        { id: "c", question: "Fourth?", type: "nsfw" },
        { id: "d", type: "truth" },
        null,
      ],
    });
    assert.deepStrictEqual(
      rows.guildQuestions?.map(({ id, type }) => [id, type]),
      [
        ["a", "truth"],
        ["a-2", "dare"],
        ["b", "wouldyourather"],
      ],
    );
    assert.strictEqual(notes.filter(({ kind }) => kind === "skipped").length, 3);
  });

  it("keeps the best score of a user who is listed twice", () => {
    const { rows } = transformGuild({
      guildID: "1",
      gameScores: [{ userID: "9", higherlower: 7 }, { userID: "9", higherlower: 3 }, { higherlower: 99 }],
    });
    assert.deepStrictEqual(rows.guildScores, [{ guildId: "1", userId: "9", score: 7 }]);
  });

  it("skips a document without a server id", () => {
    const { notes, rows } = transformGuild({ language: "de_DE" });
    assert.deepStrictEqual(rows, {});
    assert.strictEqual(notes[0]?.kind, "skipped");
  });
});

describe("everything else", () => {
  it("fills users and leaves out empty statistics", () => {
    const { rows } = transformUser({ userID: "9", truth: { used: { command: 2 } }, dare: {} });
    assert.deepInclude(rows.users?.[0], { language: "en_EN", votePrivacy: false, higherLowerHighscore: 0 });
    assert.deepStrictEqual(rows.userGameStats, [
      { userId: "9", game: "truth", commandUses: 2, replayUses: 0, yesVotes: 0, noVotes: 0 },
    ]);
  });

  it("counts a voter once", () => {
    const { notes, rows } = transformVote({
      id: "v",
      channel: "2",
      guild: null,
      type: "unknown",
      votes: { op_one: ["9", "9"], op_two: ["9", "8", ""] },
    });
    assert.deepStrictEqual(rows.voteEntries, [
      { voteId: "v", userId: "9", option: "one" },
      { voteId: "v", userId: "8", option: "two" },
    ]);
    assert.strictEqual(notes.length, 3);
    assert.deepInclude(rows.votes?.[0], { guildId: null, type: "wouldyourather", question: null });
  });

  it("keeps running games and translated questions", () => {
    const game = transformHigherLowerGame({
      id: "g",
      creator: "9",
      score: 4,
      items: { current: { id: "x" }, history: [{ id: "y" }, { id: "z" }] },
    });
    assert.deepInclude(game.rows.higherLowerGames?.[0], {
      score: 4,
      currentItemId: "x",
      previousItemIds: ["y", "z"],
    });
    const question = transformQuestion({
      id: "q",
      type: "topic",
      question: "Hi?",
      translations: { de: "Hallo?", fr: "" },
    });
    assert.deepStrictEqual(question.rows.questions?.[0]?.translations, { de: "Hallo?" });
  });

  it("drops used questions of servers without a profile", () => {
    const known = { guildID: "1", truthQuestions: ["a", "a"] };
    const count = (ids: string[]) =>
      transformUsedQuestions(known, new Set(ids)).rows.usedQuestions?.length ?? 0;
    assert.strictEqual(count(["1"]), 1);
    assert.strictEqual(count([]), 0);
  });

  it("decrypts webhooks, keeps the newest and never stores an unreadable token", async () => {
    const documents = [
      { channelId: "2", webhookId: "old", webhookToken: "plain", lastUsageTimestamp: 1 },
      { channelId: "2", webhookId: "new", webhookToken: encrypt("secret", "key"), lastUsageTimestamp: 5 },
      { channelId: "3", webhookId: "3", webhookToken: encrypt("other", "another key") },
    ];
    const { rows } = await transformWebhooks(documents, "key");
    assert.deepStrictEqual(rows.channelWebhooks, [
      { channelId: "2", guildId: null, webhookId: "new", webhookToken: "secret" },
    ]);
    const withoutKey = await transformWebhooks(documents, null);
    assert.deepStrictEqual(
      withoutKey.rows.channelWebhooks?.map(({ webhookId }) => webhookId),
      ["old"],
    );
  });
});

describe("errors", () => {
  it("finds the database error below the query text", () => {
    const deadlock = Object.assign(new Error("deadlock detected"), { code: "40P01" });
    const error = new Error("Failed query: insert ...", {
      cause: Cause.fail({ reason: { cause: deadlock } }),
    });
    assert.strictEqual(rootCause(error).code, "40P01");
    assert.strictEqual(describeError(error), "40P01 | deadlock detected");
  });
});
