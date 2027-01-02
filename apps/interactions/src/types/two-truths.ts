import type { APIUser } from "discord-api-types/v10";

export type Statements = readonly [string, string, string];

export type StatementProblem = "TwoTruths.error.different" | "TwoTruths.error.links";

export interface ShownRound {
  readonly statements: Statements;
  readonly author: APIUser | null;
}
