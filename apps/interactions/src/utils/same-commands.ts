import { isDeepStrictEqual } from "node:util";
import type {
  APIApplicationCommand,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord-api-types/v10";
import { Predicate } from "effect";
import { DISCORD_ONLY_COMMAND_FIELDS } from "../constants/discord.ts";

const isDefault = (value: unknown) =>
  Predicate.isNullish(value) ||
  value === false ||
  (Predicate.isObjectOrArray(value) && Object.keys(value).length === 0);

const withoutDefaults = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(withoutDefaults);
  if (!Predicate.isObject(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([field]) => !DISCORD_ONLY_COMMAND_FIELDS.has(field))
      .map(([field, content]) => [field, withoutDefaults(content)] as const)
      .filter(([, content]) => !isDefault(content)),
  );
};

const byName = (commands: ReadonlyArray<{ readonly name: string }>) =>
  new Map(commands.map((command) => [command.name, withoutDefaults(command)]));

export const sameCommands = (
  registered: ReadonlyArray<APIApplicationCommand>,
  wanted: ReadonlyArray<RESTPostAPIChatInputApplicationCommandsJSONBody>,
) => isDeepStrictEqual(byName(registered), byName(wanted));
