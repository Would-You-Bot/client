import { Schema } from "effect";

export class MongoError extends Schema.TaggedError<MongoError>()("MongoError", {
  operation: Schema.String,
  cause: Schema.Defect(),
}) {}

export class LiveDatabaseError extends Schema.TaggedError<LiveDatabaseError>()("LiveDatabaseError", {
  message: Schema.String,
}) {}

export class CountMismatchError extends Schema.TaggedError<CountMismatchError>()("CountMismatchError", {
  message: Schema.String,
}) {}
