import { assert, describe, it } from "vitest";
import { affordsDecoration } from "../utils/affords-decoration";

describe("affordsDecoration", () => {
  it("allows fast connections and browsers that give no hints", () => {
    assert.isTrue(affordsDecoration({}));
    assert.isTrue(affordsDecoration({ connection: { effectiveType: "4g" }, deviceMemory: 8 }));
  });

  it("refuses slow connections, data saving and weak devices", () => {
    assert.isFalse(affordsDecoration({ connection: { effectiveType: "3g" } }));
    assert.isFalse(affordsDecoration({ connection: { effectiveType: "4g", saveData: true } }));
    assert.isFalse(affordsDecoration({ deviceMemory: 2 }));
  });
});
