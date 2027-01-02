import { BROKEN_WEBHOOK_CODES } from "../constants/daily.ts";
import type { DiscordError } from "../errors/discord-error.ts";

export const isBrokenWebhook = ({ code, status }: DiscordError) =>
  code === null ? status === 404 : BROKEN_WEBHOOK_CODES.includes(code);
