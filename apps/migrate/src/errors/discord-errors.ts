import { Schema } from "effect";

export class DiscordUnavailable extends Schema.TaggedError<DiscordUnavailable>()("DiscordUnavailable", {
  message: Schema.String,
}) {}

export class DiscordStopped extends Schema.TaggedError<DiscordStopped>()("DiscordStopped", {
  message: Schema.String,
}) {}
