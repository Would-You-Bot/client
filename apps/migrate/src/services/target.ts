import { Database, DatabaseError } from "@would-you/database";
import { gatewayShards, guilds } from "@would-you/database/schema";
import { count, getColumns, inArray, type SQL, sql } from "drizzle-orm";
import { Array, Context, Effect, Layer, Schedule } from "effect";
import { RETRYABLE_CODES, WRITE_ATTEMPTS } from "../constants/retry.ts";
import { GUILD_CHILD_TABLES, MAX_QUERY_PARAMETERS, TABLES } from "../constants/tables.ts";
import type { RowsByTable, TableName, Transformed } from "../types/rows.ts";
import { rootCause } from "../utils/root-cause.ts";

const failed = (operation: string) => (cause: unknown) => new DatabaseError({ operation, cause });

export class Target extends Context.Service<
  Target,
  {
    readonly write: (batch: Transformed) => Effect.Effect<void, DatabaseError>;
    readonly count: (table: TableName) => Effect.Effect<number, DatabaseError>;
    readonly guildIds: Effect.Effect<ReadonlySet<string>, DatabaseError>;
    readonly isLive: Effect.Effect<boolean, DatabaseError>;
  }
>()("@would-you/migrate/services/Target") {
  static readonly layer = Layer.effect(
    Target,
    Effect.gen(function* () {
      const db = yield* Database;

      const upsertRows = <Name extends TableName>(name: Name, rows: NonNullable<RowsByTable[Name]>) => {
        const { table, key } = TABLES[name];
        const [first] = rows;
        if (first === undefined) return Effect.void;
        const columns = getColumns(table);
        const written = Object.entries(columns).filter(([property]) => property in first);
        const keyNames = new Set<string>(key.map((column) => column.name));
        const updated: Record<string, SQL> = Object.fromEntries(
          written
            .filter(([, column]) => !keyNames.has(column.name))
            .map(([property, column]) => [property, sql`excluded.${sql.identifier(column.name)}`]),
        );
        const size = Math.floor(MAX_QUERY_PARAMETERS / Object.keys(columns).length);
        return Effect.forEach(
          Array.chunksOf(rows as ReadonlyArray<never>, size),
          (chunk) => {
            const insert = db.insert(table).values(chunk);
            return Object.keys(updated).length === 0
              ? insert.onConflictDoNothing()
              : insert.onConflictDoUpdate({ target: [...key], set: updated as never });
          },
          { discard: true },
        );
      };

      const clearGuildChildren = (rows: RowsByTable) => {
        const ids = (rows.guilds ?? []).map((guild) => guild.guildId);
        if (ids.length === 0) return Effect.void;
        return Effect.forEach(
          GUILD_CHILD_TABLES,
          (table) => db.delete(table).where(inArray(table.guildId, ids)),
          { discard: true },
        );
      };

      return Target.of({
        write: ({ rows }) =>
          db
            .transaction(() =>
              Effect.gen(function* () {
                yield* clearGuildChildren(rows);
                for (const name of Object.keys(TABLES) as Array<TableName>) {
                  yield* upsertRows(name, rows[name] ?? []);
                }
              }),
            )
            .pipe(
              Effect.retry({
                times: WRITE_ATTEMPTS,
                schedule: Schedule.exponential("200 millis").pipe(Schedule.jittered),
                while: (error) => RETRYABLE_CODES.has(rootCause(error).code),
              }),
              Effect.mapError(failed("Target.write")),
            ),
        count: (name) =>
          db
            .select({ count: count() })
            .from(TABLES[name].table)
            .pipe(
              Effect.map(([row]) => row?.count ?? 0),
              Effect.mapError(failed("Target.count")),
            ),
        guildIds: db
          .select({ guildId: guilds.guildId })
          .from(guilds)
          .pipe(
            Effect.map((rows) => new Set(rows.map((row) => row.guildId))),
            Effect.mapError(failed("Target.guildIds")),
          ),
        isLive: db
          .select({ shardId: gatewayShards.shardId })
          .from(gatewayShards)
          .limit(1)
          .pipe(
            Effect.map((rows) => rows.length > 0),
            Effect.mapError(failed("Target.isLive")),
          ),
      });
    }),
  );
}
