import type { ChannelWebhook } from "@would-you/domain";
import { eq, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { channelWebhooks } from "../schema/index.ts";
import { firstOrNull, operation } from "../utils/query.ts";

export class ChannelWebhooks extends Context.Service<
  ChannelWebhooks,
  {
    readonly find: (channelId: string) => Effect.Effect<ChannelWebhook | null, DatabaseError>;
    readonly save: (webhook: ChannelWebhook) => Effect.Effect<void, DatabaseError>;
    readonly remove: (channelId: string) => Effect.Effect<void, DatabaseError>;
    readonly removeForGuild: (guildId: string) => Effect.Effect<void, DatabaseError>;
  }
>()("@would-you/database/repositories/ChannelWebhooks") {
  static readonly layer = Layer.effect(
    ChannelWebhooks,
    Effect.gen(function* () {
      const db = yield* Database;

      return ChannelWebhooks.of({
        find: (channelId) =>
          db
            .select({
              channelId: channelWebhooks.channelId,
              guildId: channelWebhooks.guildId,
              webhookId: channelWebhooks.webhookId,
              webhookToken: channelWebhooks.webhookToken,
              avatarUrl: channelWebhooks.avatarUrl,
            })
            .from(channelWebhooks)
            .where(eq(channelWebhooks.channelId, channelId))
            .pipe(Effect.map(firstOrNull), operation("ChannelWebhooks.find")),
        save: ({ avatarUrl, channelId, guildId, webhookId, webhookToken }) =>
          db
            .insert(channelWebhooks)
            .values({ channelId, guildId, webhookId, webhookToken, avatarUrl })
            .onConflictDoUpdate({
              target: channelWebhooks.channelId,
              set: { guildId, webhookId, webhookToken, avatarUrl, updatedAt: sql`now()` },
            })
            .pipe(Effect.asVoid, operation("ChannelWebhooks.save")),
        remove: (channelId) =>
          db
            .delete(channelWebhooks)
            .where(eq(channelWebhooks.channelId, channelId))
            .pipe(Effect.asVoid, operation("ChannelWebhooks.remove")),
        removeForGuild: (guildId) =>
          db
            .delete(channelWebhooks)
            .where(eq(channelWebhooks.guildId, guildId))
            .pipe(Effect.asVoid, operation("ChannelWebhooks.removeForGuild")),
      });
    }),
  );
}
