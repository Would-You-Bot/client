import { defineEvent } from "@webhook-sdk/core";
import { Schema } from "effect";

export const DailyMessageDue = defineEvent(
  "daily_message.due",
  Schema.Struct({
    guildId: Schema.String,
    localDate: Schema.String,
    scheduledAt: Schema.String,
  }),
);
