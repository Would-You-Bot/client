import { assert, describe, it } from "@effect/vitest";
import { canonicalTimezone, formatRatherQuestion, isPremium } from "../src/index.ts";

describe("formatRatherQuestion", () => {
  it("splits a question into two options", () => {
    assert.strictEqual(
      formatRatherQuestion("Would you rather fly or be invisible?", "en_EN", "or"),
      "1️⃣ Fly\nor\n2️⃣ Be invisible",
    );
    assert.strictEqual(
      formatRatherQuestion("Würdest du eher fliegen oder unsichtbar sein?", "de_DE", "oder"),
      "1️⃣ Fliegen\noder\n2️⃣ Unsichtbar sein",
    );
  });

  it("does not split inside a phrase like more or less", () => {
    assert.strictEqual(
      formatRatherQuestion("Would you rather earn more or less money or have free time?", "en_EN", "or"),
      "1️⃣ Earn more or less money\nor\n2️⃣ Have free time",
    );
  });

  it("gives up when there is nothing to choose", () => {
    assert.isNull(formatRatherQuestion("What is your name?", "en_EN", "or"));
  });
});

describe("isPremium", () => {
  it("ends with the paid time", () => {
    const at = (time: number) => ({ premium: true, premiumExpiresAt: new Date(time) });
    assert.isTrue(isPremium(at(10), 5));
    assert.isFalse(isPremium(at(10), 15));
    assert.isTrue(isPremium({ premium: true, premiumExpiresAt: null }, 15));
    assert.isFalse(isPremium({ premium: false, premiumExpiresAt: null }, 15));
    assert.isFalse(isPremium(null, 15));
  });
});

describe("canonicalTimezone", () => {
  it("fixes the casing without renaming a place", () => {
    assert.strictEqual(canonicalTimezone("america/new_york"), "America/New_York");
    assert.strictEqual(canonicalTimezone("Asia/Ho_Chi_Minh"), "Asia/Ho_Chi_Minh");
    assert.isNull(canonicalTimezone("Mars/Olympus"));
    assert.isNull(canonicalTimezone(""));
  });
});
