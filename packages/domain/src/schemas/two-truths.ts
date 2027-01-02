import { Schema } from "effect";
import { TWO_TRUTHS_STATEMENTS } from "../constants/two-truths.ts";
import { Language } from "./primitives.ts";

export const StatementNumber = Schema.Literals(TWO_TRUTHS_STATEMENTS);
export type StatementNumber = typeof StatementNumber.Type;

export const TwoTruthsRound = Schema.Struct({
  id: Schema.String,
  authorId: Schema.String,
  language: Language,
  lie: StatementNumber,
  revealsAt: Schema.Date,
  revealedAt: Schema.NullOr(Schema.Date),
});
export type TwoTruthsRound = typeof TwoTruthsRound.Type;

export const TwoTruthsResult = Schema.Struct({
  guesses: Schema.Tuple([Schema.Int, Schema.Int, Schema.Int]),
  winnerIds: Schema.Array(Schema.String),
});
export type TwoTruthsResult = typeof TwoTruthsResult.Type;
