import { Schema } from "effect";

export class BillingError extends Schema.TaggedError<BillingError>()("BillingError", {
  operation: Schema.String,
  cause: Schema.Defect(),
}) {}
