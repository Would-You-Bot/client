import { afterEach, assert, beforeEach, describe, it, vi } from "vitest";
import { twins } from "../lib/agentside";

const BROWSER =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0 Safari/537.36";

const visit = async (path: string, headers: Record<string, string> = {}): Promise<string> => {
  const request = new Request(`https://wouldyoubot.gg${path}`, {
    headers: { "user-agent": BROWSER, accept: "text/html", ...headers },
  });
  const response = await twins.handle(request, async () => new Response("the website"));
  return response.text();
};

describe("markdown twins", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response("<main><h1>Premium</h1><p data-ai-ignore>Hidden</p></main>", {
            headers: { "content-type": "text/html" },
          }),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("gives browsers the website", async () => {
    assert.strictEqual(await visit("/premium"), "the website");
  });

  it("gives agents markdown of the same page", async () => {
    for (const markdown of [
      await visit("/premium.md"),
      await visit("/premium", { accept: "text/markdown" }),
      await visit("/premium", { "user-agent": "ChatGPT-User/1.0" }),
    ]) {
      assert.include(markdown, "# Premium");
      assert.notInclude(markdown, "Hidden");
    }
  });

  it("leaves login, account and api pages alone", async () => {
    for (const path of ["/login", "/logout", "/premium/success", "/api/subs"]) {
      assert.strictEqual(await visit(path, { accept: "text/markdown" }), "the website", path);
    }
  });
});
