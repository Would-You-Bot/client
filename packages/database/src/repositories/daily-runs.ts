import { DAILY_MAX_LATENESS_MINUTES, type DailyRun } from "@would-you/domain";
import { and, asc, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { dailyRuns, guilds } from "../schema/index.ts";
import { firstOrNull, operation } from "../utils/query.ts";

export interface DailyRunRef {
  readonly guildId: string;
  readonly localDate: string;
}

const LATENESS_MS = DAILY_MAX_LATENESS_MINUTES * 60_000;

const matches = ({ guildId, localDate }: DailyRunRef) =>
  and(eq(dailyRuns.guildId, guildId), eq(dailyRuns.localDate, localDate));

const RUN = {
  guildId: dailyRuns.guildId,
  localDate: dailyRuns.localDate,
  scheduledAt: dailyRuns.scheduledAt,
  messageId: dailyRuns.messageId,
};

export class DailyRuns extends Context.Service<
  DailyRuns,
  {
    readonly claimDue: (
      now: Date,
      notBefore?: Date | null,
    ) => Effect.Effect<ReadonlyArray<DailyRun>, DatabaseError>;
    readonly markQueued: (runs: ReadonlyArray<DailyRunRef>) => Effect.Effect<void, DatabaseError>;
    readonly find: (run: DailyRunRef) => Effect.Effect<DailyRun | null, DatabaseError>;
    readonly markSent: (run: DailyRunRef, messageId: string) => Effect.Effect<void, DatabaseError>;
    readonly removeOld: Effect.Effect<void, DatabaseError>;
  }
>()("@would-you/database/repositories/DailyRuns") {
  static readonly layer = Layer.effect(
    DailyRuns,
    Effect.gen(function* () {
      const db = yield* Database;

      const claim = (now: Date, notBefore: Date | null) => {
        const until = sql`${now.toISOString()}::timestamptz`;
        const earliest = Math.max(now.getTime() - LATENESS_MS, notBefore?.getTime() ?? 0);
        const from = sql`${new Date(earliest).toISOString()}::timestamptz`;
        return db.execute(sql`
          INSERT INTO ${dailyRuns} (guild_id, local_date, scheduled_at)
          SELECT ${guilds.guildId}, to_char(day, 'YYYY-MM-DD'), scheduled_at
          FROM ${guilds}
          CROSS JOIN LATERAL (VALUES (0), (1)) AS offsets(days)
          CROSS JOIN LATERAL (
            SELECT (${until} AT TIME ZONE ${guilds.dailyTimezone})::date - days AS day
          ) AS local_days
          CROSS JOIN LATERAL (
            SELECT (day + ${guilds.dailyTime}::time) AT TIME ZONE ${guilds.dailyTimezone} AS scheduled_at
          ) AS times
          WHERE ${guilds.dailyEnabled} AND ${guilds.dailyChannelId} IS NOT NULL
            AND cardinality(${guilds.dailyQuestionTypes}) > 0
            AND scheduled_at <= ${until} AND scheduled_at > ${from}
            AND NOT (extract(isodow FROM day)::int - 1 = ANY (${guilds.dailyExcludedDays}))
          ON CONFLICT DO NOTHING`);
      };

      return DailyRuns.of({
        claimDue: (now, notBefore = null) =>
          claim(now, notBefore).pipe(
            Effect.andThen(
              db
                .select(RUN)
                .from(dailyRuns)
                .where(
                  and(
                    isNull(dailyRuns.queuedAt),
                    gt(dailyRuns.scheduledAt, new Date(now.getTime() - LATENESS_MS)),
                  ),
                )
                .orderBy(asc(dailyRuns.scheduledAt), asc(dailyRuns.guildId)),
            ),
            operation("DailyRuns.claimDue"),
          ),
        markQueued: (runs) =>
          runs.length === 0
            ? Effect.void
            : db
                .update(dailyRuns)
                .set({ queuedAt: sql`now()` })
                .where(or(...runs.map(matches)))
                .pipe(Effect.asVoid, operation("DailyRuns.markQueued")),
        find: (run) =>
          db
            .select(RUN)
            .from(dailyRuns)
            .where(matches(run))
            .pipe(Effect.map(firstOrNull), operation("DailyRuns.find")),
        markSent: (run, messageId) =>
          db
            .update(dailyRuns)
            .set({ messageId, sentAt: sql`now()` })
            .where(matches(run))
            .pipe(Effect.asVoid, operation("DailyRuns.markSent")),
        removeOld: db
          .delete(dailyRuns)
          .where(lt(dailyRuns.scheduledAt, sql`now() - interval '30 days'`))
          .pipe(Effect.asVoid, operation("DailyRuns.removeOld")),
      });
    }),
  );
}
