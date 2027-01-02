import { Schema } from "effect";

export class ServiceError extends Schema.TaggedError<ServiceError>()("ServiceError", {
  service: Schema.String,
  cause: Schema.Defect(),
}) {}
