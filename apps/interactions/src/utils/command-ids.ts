import type { APIApplicationCommand } from "discord-api-types/v10";

export const commandIds = <Name extends string>(
  commands: ReadonlyArray<APIApplicationCommand>,
  names: ReadonlyArray<Name>,
): Record<Name, string> =>
  Object.fromEntries(
    names.map((name) => [name, commands.find((command) => command.name === name)?.id ?? "0"]),
  ) as Record<Name, string>;
