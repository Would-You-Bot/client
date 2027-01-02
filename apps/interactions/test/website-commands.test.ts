import { readFileSync } from "node:fs";
import { assert, it } from "@effect/vitest";
import { ApplicationCommandOptionType } from "discord-api-types/v10";
import { commands } from "../src/commands/index.ts";

interface ListedCommand {
  readonly name: string;
  readonly subcommands?: ReadonlyArray<string>;
}

const COMMAND_LIST = new URL("../../website/data/commands.json", import.meta.url);

it("lists every command and subcommand on the website", () => {
  const listed: ReadonlyArray<ListedCommand> = JSON.parse(readFileSync(COMMAND_LIST, "utf8"));
  const onWebsite = listed.map(({ name, subcommands = [] }) => [name, [...subcommands].sort()]);
  const onDiscord = commands.map(({ data }) => [
    data.name,
    (data.options ?? [])
      .filter(({ type }) => type === ApplicationCommandOptionType.Subcommand)
      .map(({ name }) => name)
      .sort(),
  ]);
  assert.sameDeepMembers(onWebsite, onDiscord);
});
