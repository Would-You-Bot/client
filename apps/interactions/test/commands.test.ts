import { assert, describe, it, layer } from "@effect/vitest";
import type { APIApplicationCommand } from "discord-api-types/v10";
import { Effect, Layer } from "effect";
import { commands } from "../src/commands/index.ts";
import { CommandsLive, updateCommands } from "../src/layers/commands.ts";
import { Discord } from "../src/services/discord.ts";
import { sameCommands } from "../src/utils/same-commands.ts";
import { FakeDiscord } from "./support/fake-discord.ts";
import { TestServices } from "./support/services.ts";

const LIST = "100000000000000001/commands";
const wanted = commands.map(({ data }) => data);

const asRegistered = () =>
  wanted
    .map((command, index) => ({
      ...structuredClone(command),
      id: String(index),
      application_id: "100000000000000001",
      version: "1",
      name_localizations: null,
      default_member_permissions: command.default_member_permissions ?? null,
      dm_permission: true,
      nsfw: false,
    }))
    .reverse() as unknown as Array<APIApplicationCommand>;

const changed = (change: (first: APIApplicationCommand) => object) =>
  asRegistered().map((command, index) => (index === 0 ? { ...command, ...change(command) } : command));

describe("comparing commands", () => {
  it("ignores the order and what Discord adds", () => {
    assert.isTrue(sameCommands(asRegistered(), wanted));
  });

  it("notices new, removed and changed commands", () => {
    assert.isFalse(sameCommands(asRegistered().slice(1), wanted));
    assert.isFalse(sameCommands(asRegistered(), wanted.slice(1)));
    assert.isFalse(sameCommands(changed(() => ({ description: "Old" })) as never, wanted));
    assert.isFalse(
      sameCommands(changed(() => ({ description_localizations: { de: "Alt" } })) as never, wanted),
    );
    assert.isFalse(sameCommands(changed(() => ({ default_member_permissions: "8192" })) as never, wanted));
    assert.isFalse(
      sameCommands(
        changed(() => ({ options: [{ type: 3, name: "old", description: "Old", required: true }] })) as never,
        wanted,
      ),
    );
  });
});

const updates = Effect.map(FakeDiscord, ({ requests }) =>
  requests.filter(({ method, path }) => method === "PUT" && path.endsWith("/commands")),
);

layer(TestServices, { timeout: "60 seconds" })("updating commands at the start", (test) => {
  test.effect("registers them once, then leaves them alone", () =>
    Effect.gen(function* () {
      const { messages } = yield* FakeDiscord;
      const discord = yield* Discord;
      messages.set(`PUT ${LIST}`, asRegistered());
      yield* updateCommands;
      assert.lengthOf(yield* updates, 1);

      messages.set(`GET ${LIST}`, asRegistered());
      assert.lengthOf(yield* discord.commands, commands.length);
      yield* updateCommands;
      assert.lengthOf(yield* updates, 1);
    }),
  );

  test.effect("does not hold up the start when Discord fails", () =>
    Effect.gen(function* () {
      const { failures } = yield* FakeDiscord;
      const discord = yield* Discord;
      yield* discord.registerCommands([]);
      failures.set(/^GET .*\/commands$/, { status: 403 });
      yield* Effect.scoped(Layer.build(CommandsLive));
      const error = yield* Effect.flip(updateCommands);
      assert.strictEqual(error.operation, "commands");
      failures.clear();
    }),
  );
});
