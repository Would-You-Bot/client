import { ChevronDown } from "lucide-react";
import CopyCommand from "@/components/CopyCommand";
import type { Command } from "@/types/command";

interface CommandRowProps {
  command: Command;
  group: string;
}

interface CommandDetailProps {
  title: string;
  values: ReadonlyArray<string>;
}

const CommandDetail = ({ title, values }: CommandDetailProps) => (
  <div className="flex flex-col items-start gap-1.5">
    <h4 className="text-sm font-medium">{title}</h4>
    <p className="rounded-md border bg-muted px-2 py-1 font-mono text-xs leading-5">{values.join(", ")}</p>
  </div>
);

export const CommandRow = ({ command, group }: CommandRowProps) => (
  <details name={group} className="group/command border-b last:border-b-0">
    <summary
      data-ai-content={`### /${command.name}\n\n${command.description}`}
      className="flex cursor-pointer list-none items-center gap-4 px-4 py-4 transition-colors hover:bg-muted sm:px-5"
    >
      <span className="grid min-w-0 flex-1 gap-1 sm:grid-cols-[11rem_1fr] sm:items-baseline sm:gap-4">
        <h3 className="font-sans text-[0.9375rem] tracking-normal">
          <span className="text-muted-foreground">/</span>
          {command.name}
        </h3>
        <span className="text-sm text-pretty text-muted-foreground">{command.description}</span>
      </span>
      <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open/command:rotate-180" />
    </summary>
    <div className="flex flex-col gap-4 px-4 pt-1 pb-5 sm:pr-5 sm:pl-[13.25rem]">
      <div className="flex flex-col items-start gap-1.5">
        <h4 className="text-sm font-medium">Usage</h4>
        <CopyCommand>{command.usage}</CopyCommand>
      </div>
      {command.subcommands && <CommandDetail title="Subcommands" values={command.subcommands} />}
      {command.options && <CommandDetail title="Options" values={command.options} />}
    </div>
  </details>
);
