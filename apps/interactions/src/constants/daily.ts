import {
  INVALID_WEBHOOK_TOKEN,
  MISSING_ACCESS,
  MISSING_PERMISSIONS,
  UNKNOWN_CHANNEL,
  UNKNOWN_WEBHOOK,
} from "./discord.ts";

export const DAILY_TENANT = "daily-messages";
export const DAILY_ENDPOINT_PATH = "/daily/messages";
export const DAILY_RECEIVER_PATH = "/daily/deliveries";
export const DAILY_JOB_PATH = "/jobs/daily";
export const DAILY_DEADLINE_MINUTES = 30;
export const DAILY_THREAD_ARCHIVE_MINUTES = 1440;
export const DEFAULT_WEBHOOK_NAME = "Would You";

const TOO_MANY_WEBHOOKS = 30_007;

export const BROKEN_WEBHOOK_CODES: ReadonlyArray<unknown> = [UNKNOWN_WEBHOOK, INVALID_WEBHOOK_TOKEN];

export const DAILY_SETUP_PROBLEMS: Readonly<Record<number, string>> = {
  [UNKNOWN_CHANNEL]: "The daily message channel no longer exists. Choose a new one with `/settings qotd`.",
  [MISSING_ACCESS]:
    "I can't see the daily message channel. Give me access to it and turn daily messages on again.",
  [MISSING_PERMISSIONS]:
    "I'm missing the `Manage Webhooks` permission in the daily message channel. Give it to me and turn daily messages on again.",
  [TOO_MANY_WEBHOOKS]:
    "The daily message channel has the maximum number of webhooks. Remove one and turn daily messages on again.",
};
export const AVATAR_TIMEOUT_MS = 10_000;
