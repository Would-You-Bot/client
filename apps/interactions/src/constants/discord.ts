export const PRODUCTION_APPLICATION_ID = "981649513427111957";
export const UNKNOWN_WEBHOOK = 10015;
export const UNKNOWN_CHANNEL = 10003;
export const UNKNOWN_MESSAGE = 10008;
export const INVALID_WEBHOOK_TOKEN = 50027;
export const MISSING_ACCESS = 50001;
export const MISSING_PERMISSIONS = 50013;

export const DISCORD_ONLY_COMMAND_FIELDS: ReadonlySet<string> = new Set([
  "id",
  "application_id",
  "version",
  "dm_permission",
  "default_permission",
  "name_localized",
  "description_localized",
]);
