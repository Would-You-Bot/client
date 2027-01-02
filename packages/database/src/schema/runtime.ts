import type { FeaturedGuild } from "@would-you/domain";
import { sql } from "drizzle-orm";
import { index, integer, jsonb, primaryKey, snakeCase, text } from "drizzle-orm/pg-core";
import { instant } from "./columns.ts";
import { guildReference } from "./guilds.ts";

export const dailyRuns = snakeCase.table(
  "daily_runs",
  {
    guildId: guildReference(),
    localDate: text().notNull(),
    scheduledAt: instant().notNull(),
    queuedAt: instant(),
    messageId: text(),
    sentAt: instant(),
  },
  (table) => [
    primaryKey({ columns: [table.guildId, table.localDate] }),
    index("daily_runs_unqueued_idx").on(table.scheduledAt).where(sql`${table.queuedAt} IS NULL`),
  ],
);

export const cooldowns = snakeCase.table(
  "cooldowns",
  { key: text().primaryKey(), expiresAt: instant().notNull() },
  (table) => [index("cooldowns_expiry_idx").on(table.expiresAt)],
);

export const gatewayShards = snakeCase.table("gateway_shards", {
  shardId: integer().primaryKey(),
  status: text().notNull(),
  ping: integer().notNull(),
  guildCount: integer().notNull(),
  memberCount: integer().notNull(),
  featuredGuilds: jsonb().$type<ReadonlyArray<FeaturedGuild>>().notNull().default([]),
  updatedAt: instant().notNull().defaultNow(),
});
