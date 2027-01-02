import type { ChannelMode, Guild, GuildPatch, QuestionMode, ReplayChannel } from "@would-you/domain";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { guildChannelModes, guildReplayChannels, guilds } from "../schema/index.ts";
import { excluded } from "../utils/excluded.ts";
import { fromGuildPatch, toGuild } from "../utils/guild-row.ts";
import { operation } from "../utils/query.ts";

export interface PremiumGrant {
  readonly expiresAt: Date | null;
  readonly userId: string | null;
}

export class Guilds extends Context.Service<
  Guilds,
  {
    readonly find: (guildId: string) => Effect.Effect<Guild | null, DatabaseError>;
    readonly ensure: (guildId: string) => Effect.Effect<Guild, DatabaseError>;
    readonly touch: (guildId: string) => Effect.Effect<Guild, DatabaseError>;
    readonly update: (guildId: string, patch: GuildPatch) => Effect.Effect<Guild, DatabaseError>;
    readonly disableDaily: (guildId: string, reason: string | null) => Effect.Effect<void, DatabaseError>;
    readonly grantPremium: (guildId: string, grant: PremiumGrant) => Effect.Effect<Guild, DatabaseError>;
    readonly revokePremium: (guildId: string) => Effect.Effect<void, DatabaseError>;
    readonly replayChannels: (guildId: string) => Effect.Effect<ReadonlyArray<ReplayChannel>, DatabaseError>;
    readonly setReplayChannels: (
      channels: ReadonlyArray<ReplayChannel>,
    ) => Effect.Effect<void, DatabaseError>;
    readonly removeReplayChannels: (
      guildId: string,
      channelIds: ReadonlyArray<string>,
    ) => Effect.Effect<void, DatabaseError>;
    readonly channelModes: (guildId: string) => Effect.Effect<ReadonlyArray<ChannelMode>, DatabaseError>;
    readonly setChannelModes: (
      guildId: string,
      channelIds: ReadonlyArray<string>,
      mode: QuestionMode | null,
    ) => Effect.Effect<void, DatabaseError>;
  }
>()("@would-you/database/repositories/Guilds") {
  static readonly layer = Layer.effect(
    Guilds,
    Effect.gen(function* () {
      const db = yield* Database;
      const now = sql`now()`;

      const select = (guildId: string) => db.select().from(guilds).where(eq(guilds.guildId, guildId));

      const create = (guildId: string) =>
        db.insert(guilds).values({ guildId, joinedAt: now }).onConflictDoNothing();

      const first = <E, R>(rows: Effect.Effect<ReadonlyArray<typeof guilds.$inferSelect>, E, R>) =>
        Effect.flatMap(rows, ([row]) =>
          row === undefined
            ? Effect.die(new Error("An upsert returned no server"))
            : Effect.succeed(toGuild(row)),
        );

      const removeModes = (guildId: string, channelIds: ReadonlyArray<string>) =>
        db
          .delete(guildChannelModes)
          .where(
            and(
              eq(guildChannelModes.guildId, guildId),
              inArray(guildChannelModes.channelId, [...channelIds]),
            ),
          );

      const saveModes = (guildId: string, channelIds: ReadonlyArray<string>, questionMode: QuestionMode) =>
        db
          .insert(guildChannelModes)
          .values(channelIds.map((channelId) => ({ guildId, channelId, questionMode })))
          .onConflictDoUpdate({
            target: [guildChannelModes.guildId, guildChannelModes.channelId],
            set: { questionMode },
          });

      return Guilds.of({
        find: (guildId) =>
          select(guildId).pipe(
            Effect.map(([row]) => (row === undefined ? null : toGuild(row))),
            operation("Guilds.find"),
          ),
        ensure: (guildId) =>
          create(guildId).pipe(Effect.andThen(first(select(guildId))), operation("Guilds.ensure")),
        touch: (guildId) =>
          first(
            db
              .insert(guilds)
              .values({ guildId, joinedAt: now, lastUsedAt: now })
              .onConflictDoUpdate({ target: guilds.guildId, set: { lastUsedAt: now } })
              .returning(),
          ).pipe(operation("Guilds.touch")),
        update: (guildId, patch) =>
          create(guildId).pipe(
            Effect.andThen(
              first(
                db
                  .update(guilds)
                  .set({ ...fromGuildPatch(patch), updatedAt: now })
                  .where(eq(guilds.guildId, guildId))
                  .returning(),
              ),
            ),
            operation("Guilds.update"),
          ),
        disableDaily: (guildId, reason) =>
          db
            .update(guilds)
            .set({ dailyEnabled: false, dailyError: reason, updatedAt: now })
            .where(and(eq(guilds.guildId, guildId), eq(guilds.dailyEnabled, true)))
            .pipe(Effect.asVoid, operation("Guilds.disableDaily")),
        grantPremium: (guildId, { expiresAt, userId }) =>
          first(
            db
              .insert(guilds)
              .values({
                guildId,
                joinedAt: now,
                premium: true,
                premiumExpiresAt: expiresAt,
                premiumUserId: userId,
              })
              .onConflictDoUpdate({
                target: guilds.guildId,
                set: {
                  premium: true,
                  premiumPending: false,
                  premiumExpiresAt: sql`CASE
                    WHEN ${excluded(guilds.premiumExpiresAt)} IS NULL THEN NULL
                    WHEN ${guilds.premium} AND ${guilds.premiumExpiresAt} IS NULL THEN NULL
                    ELSE greatest(${guilds.premiumExpiresAt}, ${excluded(guilds.premiumExpiresAt)})
                  END`,
                  premiumUserId: sql`coalesce(${excluded(guilds.premiumUserId)}, ${guilds.premiumUserId})`,
                  updatedAt: now,
                },
              })
              .returning(),
          ).pipe(operation("Guilds.grantPremium")),
        revokePremium: (guildId) =>
          db
            .update(guilds)
            .set({
              premium: false,
              premiumPending: false,
              premiumExpiresAt: null,
              premiumUserId: null,
              updatedAt: now,
            })
            .where(eq(guilds.guildId, guildId))
            .pipe(Effect.asVoid, operation("Guilds.revokePremium")),
        replayChannels: (guildId) =>
          db
            .select()
            .from(guildReplayChannels)
            .where(eq(guildReplayChannels.guildId, guildId))
            .orderBy(asc(guildReplayChannels.name))
            .pipe(operation("Guilds.replayChannels")),
        setReplayChannels: (channels) =>
          channels.length === 0
            ? Effect.void
            : db
                .insert(guildReplayChannels)
                .values([...channels])
                .onConflictDoUpdate({
                  target: [guildReplayChannels.guildId, guildReplayChannels.channelId],
                  set: {
                    cooldownMs: excluded(guildReplayChannels.cooldownMs),
                    name: excluded(guildReplayChannels.name),
                  },
                })
                .pipe(Effect.asVoid, operation("Guilds.setReplayChannels")),
        removeReplayChannels: (guildId, channelIds) =>
          channelIds.length === 0
            ? Effect.void
            : db
                .delete(guildReplayChannels)
                .where(
                  and(
                    eq(guildReplayChannels.guildId, guildId),
                    inArray(guildReplayChannels.channelId, [...channelIds]),
                  ),
                )
                .pipe(Effect.asVoid, operation("Guilds.removeReplayChannels")),
        channelModes: (guildId) =>
          db
            .select()
            .from(guildChannelModes)
            .where(eq(guildChannelModes.guildId, guildId))
            .orderBy(asc(guildChannelModes.channelId))
            .pipe(operation("Guilds.channelModes")),
        setChannelModes: (guildId, channelIds, mode) => {
          if (channelIds.length === 0) return Effect.void;
          const write: Effect.Effect<unknown, unknown> =
            mode === null ? removeModes(guildId, channelIds) : saveModes(guildId, channelIds, mode);
          return write.pipe(Effect.asVoid, operation("Guilds.setChannelModes"));
        },
      });
    }),
  );
}
