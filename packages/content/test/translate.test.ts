import { assert, describe, it } from "@effect/vitest";
import { LANGUAGES } from "@would-you/domain";
import { findHigherLowerItem, higherLowerItems, questionText, translate } from "../src/index.ts";
import { DICTIONARIES } from "./constants/dictionaries.ts";
import { flatten, placeholders } from "./utils/texts.ts";

describe("translate", () => {
  it("fills placeholders and keeps unknown ones", () => {
    assert.include(translate("en_EN", "HigherLower.error.user", { user: "Sam" }), "Sam");
    assert.include(translate("en_EN", "HigherLower.error.user"), "{user}");
  });

  it.each(LANGUAGES)("has the same texts and placeholders in %s", (language) => {
    const english = flatten(DICTIONARIES.en_EN);
    const translated = flatten(DICTIONARIES[language]);
    assert.sameMembers([...translated.keys()], [...english.keys()]);
    for (const [key, text] of english) {
      assert.sameMembers(placeholders(translated.get(key)), placeholders(text), key);
    }
  });

  it("uses the translated question when there is one", () => {
    const question = { question: "Hi", translations: { de: "Hallo", fr: null } };
    assert.strictEqual(questionText(question, "de_DE"), "Hallo");
    assert.strictEqual(questionText(question, "fr_FR"), "Hi");
    assert.strictEqual(questionText(question, "it_IT"), "Hi");
  });
});

describe("higher or lower", () => {
  it("finds every item by id", () => {
    assert.isTrue(higherLowerItems.every((item) => findHigherLowerItem(item.id) === item));
  });
});
