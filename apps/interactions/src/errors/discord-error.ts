import { Schema } from "effect";

export class DiscordError extends Schema.TaggedError<DiscordError>()("DiscordError", {
  operation: Schema.String,
  code: Schema.NullOr(Schema.Union([Schema.Number, Schema.String])),
  status: Schema.NullOr(Schema.Number),
  cause: Schema.Defect(),
}) {}
