import { assert, describe, it } from "@effect/vitest";
import { formatRatherQuestion, LANGUAGES, RATHER_GRAMMAR } from "@would-you/domain";
import questions from "../data/questions.json" with { type: "json" };
import { questionText, translate } from "../src/index.ts";

const rather = questions.filter(({ type }) => type === "wouldyourather");

describe("the Would You Rather questions", () => {
  it.each(LANGUAGES)("all split into two clean options in %s", (language) => {
    const orWord = translate(language, "Rather.embed.uselessname2");
    for (const question of rather) {
      const text = questionText(question, language);
      const [first = "", or, second = "", note = "-# "] =
        formatRatherQuestion(text, language, orWord)?.split("\n") ?? [];
      const options = [first.replace("1️⃣ ", ""), second.replace("2️⃣ ", "")];
      assert.strictEqual(or, orWord, text);
      assert.notStrictEqual(options[0], options[1], text);
      assert.isTrue(note.startsWith("-# "), text);
      for (const option of options) {
        assert.isNotEmpty(option, text);
        assert.notMatch(option, /[?¿]/, text);
        assert.notMatch(option, RATHER_GRAMMAR[language].opening, text);
        assert.notMatch(option, RATHER_GRAMMAR[language].repeatedOpening, text);
        assert.strictEqual(option.split("(").length, option.split(")").length, text);
      }
    }
  });
});
