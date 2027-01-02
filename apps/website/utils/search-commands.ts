import type { Command } from "@/types/command";

export const searchCommands = (commands: ReadonlyArray<Command>, term: string): ReadonlyArray<Command> => {
  const wanted = term.toLowerCase();
  return commands.filter(
    ({ description, name }) =>
      name.toLowerCase().includes(wanted) || description.toLowerCase().includes(wanted),
  );
};
