import { fileURLToPath } from "node:url";

export const MIGRATIONS_DIRECTORY = fileURLToPath(
  new URL(import.meta.url.includes("/dist/") ? "./migrations" : "../../migrations", import.meta.url),
);

export const MIGRATION_LOCK_ID = 7_302_117;
