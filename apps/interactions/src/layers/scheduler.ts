import { Cooldowns, DailyRuns, Database } from "@would-you/database";
import { sql } from "drizzle-orm";
import { Effect, Layer, Schedule } from "effect";
import { AppConfig } from "../config/app-config.ts";
import { DAILY_TENANT } from "../constants/daily.ts";
import { DailyMessages } from "../services/daily-messages.ts";
import { Directories } from "../services/directories.ts";
import { DiscordPremium } from "../services/discord-premium.ts";

const every = (cron: string, job: Effect.Effect<unknown>) =>
  job.pipe(Effect.schedule(Schedule.cron(cron)), Effect.forkScoped);

export const SchedulerLive = Layer.effectDiscard(
  Effect.gen(function* () {
    const { scheduler } = yield* AppConfig;
    const daily = yield* DailyMessages;
    const directories = yield* Directories;
    const discordPremium = yield* DiscordPremium;
    const cooldowns = yield* Cooldowns;
    const runs = yield* DailyRuns;
    const db = yield* Database;

    const cleanUp = Effect.gen(function* () {
      yield* cooldowns.removeExpired;
      yield* runs.removeOld;
      yield* db.execute(sql`
        DELETE FROM webhook_messages
        WHERE tenant_id = ${DAILY_TENANT} AND created_at < now() - interval '30 days'`);
    }).pipe(Effect.catch((error) => Effect.logError("Old rows could not be removed", error)));

    if (scheduler === "internal") {
      yield* daily.schedule.pipe(Effect.forkScoped);
      yield* every("* * * * *", daily.schedule);
    }
    yield* discordPremium.renew.pipe(Effect.forkScoped);
    yield* every("*/10 * * * *", discordPremium.renew);
    yield* every("7 * * * *", cleanUp);
    yield* every("3 * * * *", directories.postServerCount);
  }),
);
