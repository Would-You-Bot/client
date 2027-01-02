import { assert, describe, it } from "@effect/vitest";
import type { GatewayGuildCreateDispatchData, GatewayGuildDeleteDispatchData } from "discord-api-types/v10";
import { GuildTracker } from "../src/utils/guild-tracker.ts";

const guild = (id: string, features: string[] = []) =>
  ({
    id,
    name: `Server ${id}`,
    icon: null,
    owner_id: "1",
    member_count: 10,
    features,
    vanity_url_code: null,
  }) as unknown as GatewayGuildCreateDispatchData;
const removal = (id: string, unavailable?: boolean) =>
  ({ id, unavailable }) as GatewayGuildDeleteDispatchData;

describe("GuildTracker", () => {
  it("does not announce servers that only came online", () => {
    const tracker = new GuildTracker();
    tracker.ready(["1", "2"]);
    assert.isNull(tracker.create(guild("1")));
    assert.strictEqual(tracker.size, 2);
  });

  it("announces a new server, and names one that was left", () => {
    const tracker = new GuildTracker();
    tracker.ready(["1"]);
    assert.strictEqual(tracker.create(guild("2"))?.name, "Server 2");
    assert.strictEqual(tracker.delete(removal("2"))?.name, "Server 2");
    assert.strictEqual(tracker.size, 1);
  });

  it("treats an outage as neither leaving nor joining", () => {
    const tracker = new GuildTracker();
    tracker.ready(["1"]);
    tracker.create(guild("1"));
    assert.isNull(tracker.delete(removal("1", true)));
    assert.isNull(tracker.create(guild("1")));
    assert.strictEqual(tracker.size, 1);
  });

  it("announces servers joined while the connection was down", () => {
    const tracker = new GuildTracker();
    tracker.ready(["1"]);
    tracker.create(guild("1"));
    tracker.ready(["1", "2"]);
    assert.isNull(tracker.create(guild("1")));
    assert.strictEqual(tracker.create(guild("2"))?.id, "2");
  });

  it("counts members and lists featured servers", () => {
    const tracker = new GuildTracker();
    tracker.create(guild("1", ["VERIFIED"]));
    tracker.create(guild("2"));
    assert.strictEqual(tracker.changeMembers("1", 1)?.memberCount, 11);
    assert.strictEqual(tracker.memberCount, 21);
    assert.deepStrictEqual(
      tracker.featured.map(({ id }) => id),
      ["1"],
    );
  });
});
