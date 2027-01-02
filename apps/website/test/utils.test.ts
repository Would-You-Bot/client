import { afterEach, assert, describe, it, vi } from "vitest";
import { readCookies, writeCookie } from "../lib/cookieUtils";
import { safeRedirect } from "../utils/safe-redirect";
import { shardOfServer } from "../utils/shard-of-server";

describe("safeRedirect", () => {
  it("stays on the website", () => {
    assert.strictEqual(safeRedirect("/premium?type=monthly#plans"), "/premium?type=monthly#plans");
    for (const target of [
      "https://evil.test",
      "//evil.test",
      "/\\evil.test",
      "/\t/evil.test",
      "evil",
      "",
      null,
    ]) {
      assert.strictEqual(safeRedirect(target), "/", String(target));
    }
  });
});

describe("shardOfServer", () => {
  it("finds the shard of a server", () => {
    assert.strictEqual(shardOfServer("1009562516105461780", 16), Number((1009562516105461780n >> 22n) % 16n));
    assert.isNull(shardOfServer("abc", 16));
    assert.isNull(shardOfServer("1009562516105461780", 0));
  });
});

describe("cookies", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("are left alone where the browser forbids them, as in the frame on top.gg", () => {
    const forbidden = () => {
      throw new Error("The document is sandboxed");
    };
    vi.stubGlobal("document", Object.defineProperty({}, "cookie", { get: forbidden, set: forbidden }));
    assert.strictEqual(readCookies(), "");
    assert.doesNotThrow(() => writeCookie("a=b"));
  });
});
