import { Effect, Layer, Schedule } from "effect";
import { commands } from "../commands/index.ts";
import { Discord } from "../services/discord.ts";
import { sameCommands } from "../utils/same-commands.ts";

const wanted = commands.map(({ data }) => data);

export const updateCommands = Effect.gen(function* () {
  const discord = yield* Discord;
  if (sameCommands(yield* discord.commands, wanted))
    return yield* Effect.logInfo("The registered commands are up to date");
  const registered = yield* discord.registerCommands(wanted);
  yield* Effect.logInfo(`${registered.length} commands are registered`);
});

export const CommandsLive = Layer.effectDiscard(
  updateCommands.pipe(
    Effect.retry({ times: 4, schedule: Schedule.exponential("2 seconds") }),
    Effect.catch((error) => Effect.logError("The commands could not be updated", error)),
    Effect.forkScoped,
  ),
);
