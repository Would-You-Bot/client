import { assert, describe, it } from "@effect/vitest";
import { LANGUAGES } from "@would-you/domain";
import questions from "../data/questions.json" with { type: "json" };
import { questionText } from "../src/index.ts";
import { STYLE } from "./constants/style.ts";

const withoutNotes = (text: string) => text.replaceAll(/\s*\([^)]*\)/g, "").trim();
const isQuestion = (text: string) => /\?["»”]?$/.test(withoutNotes(text));

describe("the questions", () => {
  it("have their own id and every translation", () => {
    assert.strictEqual(new Set(questions.map(({ id }) => id)).size, questions.length);
    for (const { question, translations } of questions) {
      assert.sameMembers(Object.keys(translations), ["de", "es", "fr", "it"], question);
      assert.isTrue(
        Object.values(translations).every((text: string) => text.trim() !== ""),
        question,
      );
    }
  });

  it.each(LANGUAGES)("follow the style guide in %s", (language) => {
    for (const question of questions) {
      const text = questionText(question, language);
      assert.strictEqual(text, text.trim());
      assert.notMatch(text, STYLE[language].formalAddress, text);
      assert.match(text, /[.?!)"»”…]$/, text);
      assert.strictEqual(isQuestion(text), isQuestion(question.question), text);
      if (language === "es_ES") assert.strictEqual(text.split("?").length, text.split("¿").length, text);
      if (language === "fr_FR") assert.notMatch(text, /\S[?!;]/, text);
    }
  });

  it.each(LANGUAGES)("have one clear choice for Would You Rather in %s", (language) => {
    for (const question of questions.filter(({ type }) => type === "wouldyourather")) {
      const text = questionText(question, language);
      assert.match(text, STYLE[language].ratherOpening, text);
      assert.lengthOf(withoutNotes(text).match(STYLE[language].or) ?? [], 1, text);
    }
  });

  it.each(LANGUAGES)("open every Most Likely To question the same way in %s", (language) => {
    const mostLikely = questions.filter(({ type }) => type === "mostlikelyto");
    const texts = mostLikely.map((question) => questionText(question, language));
    assert.isAtLeast(texts.length, 150);
    assert.strictEqual(new Set(texts).size, texts.length);
    for (const text of texts) assert.match(text, STYLE[language].mostLikelyOpening, text);
  });
});
