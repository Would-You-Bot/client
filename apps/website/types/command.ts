export interface Command {
  readonly name: string;
  readonly description: string;
  readonly usage: string;
  readonly category: string;
  readonly subcommands?: ReadonlyArray<string>;
  readonly options?: ReadonlyArray<string>;
}
