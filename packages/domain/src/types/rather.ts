export interface RatherGrammar {
  readonly opening: RegExp;
  readonly repeatedOpening: RegExp;
  readonly connector: RegExp;
  readonly fixedPairs: ReadonlyArray<readonly [string, string]>;
}
