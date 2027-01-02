import { assert, describe, it } from "@effect/vitest";
import { type CustomQuestion, EMPTY_WELCOME_EMBED } from "@would-you/domain";
import { DailyCard } from "../src/cards/games/daily-card.ts";
import { fillPlaceholders, SAMPLE_VALUES } from "../src/utils/placeholders.ts";
import { exportQuestions, planImport } from "../src/utils/question-import.ts";
import { parseResultRequest } from "../src/utils/result-request.ts";
import { parseCooldown, resolveTimezone } from "../src/utils/settings.ts";
import { buildWelcomeEmbed, welcomeFieldProblem } from "../src/utils/welcome-embed.ts";

const custom = (id: string): CustomQuestion => ({
  guildId: "1",
  id,
  type: "truth",
  question: `Question ${id}`,
});
const target = { guildId: "1", existing: [], unlimited: false };

describe("question import", () => {
  it("reads back what was exported", () => {
    const questions = [custom("a"), custom("b")];
    assert.deepStrictEqual(planImport(exportQuestions(questions), target), { questions, limited: [] });
  });

  it("skips questions that are already there and stops at the free limit", () => {
    const existing = Array.from({ length: 99 }, (_, index) => custom(String(index)));
    const content = { truth: [{ id: "0", question: "Again" }, { question: "One" }, { question: "Two" }] };
    const plan = planImport(content, { ...target, existing });
    assert.isTrue("questions" in plan && plan.questions.length === 1 && plan.limited[0] === "truth");
    const premium = planImport(content, { ...target, existing, unlimited: true });
    assert.isTrue("questions" in premium && premium.questions.length === 2);
  });

  it.each([
    [null],
    [{}],
    [[]],
    [{ truth: [] }],
    [{ truth: [{ question: 1 }] }],
    [{ other: [{ question: "a" }] }],
    ["text"],
  ])("refuses %j", (content) => {
    assert.isTrue("problem" in planImport(content, target));
  });
});

describe("welcome messages", () => {
  it("fills every placeholder each time it appears and leaves unknown ones", () => {
    assert.strictEqual(
      fillPlaceholders("{{guild_name}} {{guild_name}}{{new_line}}{{nope}} $&", SAMPLE_VALUES),
      "Server Server\n{{nope}} $&",
    );
  });

  it("falls back when the embed is empty or only has broken links", () => {
    assert.isNull(buildWelcomeEmbed(EMPTY_WELCOME_EMBED, SAMPLE_VALUES));
    const embed = buildWelcomeEmbed(
      {
        ...EMPTY_WELCOME_EMBED,
        title: "Hi",
        image: "not a link",
        footerUrl: "https://example.com/a.png",
        color: "Blue",
      },
      SAMPLE_VALUES,
    );
    assert.deepStrictEqual(Object.keys(embed ?? {}).sort(), ["color", "title"]);
  });

  it("checks links and lengths", () => {
    assert.isNull(welcomeFieldProblem("image", "{{user_avatarUrl}}"));
    assert.isString(welcomeFieldProblem("image", "javascript:alert(1)"));
    assert.isString(welcomeFieldProblem("title", "x".repeat(257)));
  });
});

describe("settings input", () => {
  it.each(["", "abc", "1", "-5", "99999999", "NaN", "Infinity"])("refuses the cooldown %j", (value) => {
    assert.isTrue("problem" in parseCooldown(value));
  });

  it("accepts decimals and fixes the case of a time zone", () => {
    assert.deepStrictEqual(parseCooldown("2.5"), { milliseconds: 2500 });
    assert.strictEqual(resolveTimezone("europe/berlin"), "Europe/Berlin");
    assert.isNull(resolveTimezone("Berlin"));
    assert.isNull(resolveTimezone("Mars/Base"));
  });
});

describe("result buttons", () => {
  it("keeps the chosen list when refreshing and paging", () => {
    assert.deepStrictEqual(parseResultRequest("refresh_abc_op_two_3", undefined), {
      voteId: "abc",
      view: "op_two",
      page: 3,
      opens: false,
    });
    assert.strictEqual(parseResultRequest("nav_next_abc_op_one_0", undefined)?.page, 1);
    assert.strictEqual(parseResultRequest("select_abc", "op_one")?.view, "op_one");
    assert.isTrue(parseResultRequest("abc", undefined)?.opens);
  });
});

describe("daily card", () => {
  const question = {
    id: "1",
    type: "dare",
    custom: false,
    language: "en_EN",
    question: "Sing",
    split: null,
    formatted: "**Sing**",
  } as const;
  const daily = new DailyCard(question, "mixed", "900000000000000001");

  it("pings the role from the content of an embed message", () => {
    const message = daily.toMessage();
    assert.strictEqual(message.content, "<@&900000000000000001>");
    assert.deepStrictEqual(message.allowed_mentions, { parse: [], roles: ["900000000000000001"] });
  });

  it("pings the role from a text component of a card, which cannot have content", () => {
    const message = daily.toMessage({ format: "v2" });
    assert.isUndefined(message.content);
    assert.deepStrictEqual(message.components?.[0], { type: 10, content: "<@&900000000000000001>" });
    assert.deepStrictEqual(message.allowed_mentions, { parse: [], roles: ["900000000000000001"] });
  });
});
