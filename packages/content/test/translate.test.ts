import { assert, describe, it } from "@effect/vitest";
import { formatRatherQuestion } from "@would-you/domain";
import { findHigherLowerItem, higherLowerItems, questionText, translate } from "../src/index.ts";

describe("translate", () => {
  it("fills placeholders and keeps unknown ones", () => {
    assert.include(translate("en_EN", "HigherLower.error.user", { user: "Sam" }), "Sam");
    assert.include(translate("en_EN", "HigherLower.error.user"), "{user}");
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

describe("formatRatherQuestion", () => {
  it("splits at the right word in every language", () => {
    assert.strictEqual(
      formatRatherQuestion("Would you rather eat soup or eat salad?", "en_EN", "or"),
      "1️⃣ Eat soup\nor\n2️⃣ Eat salad",
    );
    assert.strictEqual(
      formatRatherQuestion("Würdest du lieber Suppe essen oder Salat essen?", "de_DE", "oder"),
      "1️⃣ Suppe essen\noder\n2️⃣ Salat essen",
    );
    assert.isNull(formatRatherQuestion("Would you rather sing?", "en_EN", "or"));
  });
});
