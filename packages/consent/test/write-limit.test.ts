import { expect, it } from "vitest";
import { MAX_BODY_BYTES, WINDOW_MS, WRITES_PER_WINDOW } from "../src/constants/consent.ts";
import { createWriteLimit } from "../src/utils/write-limit.ts";

const write = (ip: string, headers: Record<string, string> = {}) =>
  new Request("https://wouldyoubot.gg/api/c15t/subjects", {
    method: "POST",
    headers: { "cf-connecting-ip": ip, ...headers },
  });

it("limits writes for each visitor and starts over in the next window", () => {
  let time = 0;
  const limit = createWriteLimit(() => time);
  for (let count = 0; count < WRITES_PER_WINDOW; count++) expect(limit(write("1.1.1.1"))).toBeNull();
  expect(limit(write("1.1.1.1"))?.status).toBe(429);
  expect(limit(write("2.2.2.2"))).toBeNull();
  time = WINDOW_MS;
  expect(limit(write("1.1.1.1"))).toBeNull();
});

it("never limits reads", () => {
  const limit = createWriteLimit();
  const read = new Request("https://wouldyoubot.gg/api/c15t/init");
  for (let count = 0; count <= WRITES_PER_WINDOW; count++) expect(limit(read)).toBeNull();
});

it("refuses large bodies", () => {
  expect(createWriteLimit()(write("1.1.1.1", { "content-length": String(MAX_BODY_BYTES + 1) }))?.status).toBe(
    413,
  );
});
