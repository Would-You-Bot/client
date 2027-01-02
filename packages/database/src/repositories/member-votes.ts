import { ANONYMOUS_USER_PREFIX, type MemberStandings } from "@would-you/domain";
import { count, eq, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { memberVoteEntries, users } from "../schema/index.ts";
import { operation } from "../utils/query.ts";

interface MemberVote {
  readonly voteId: string;
  readonly userId: string;
  readonly targetId: string;
}

export class MemberVotes extends Context.Service<
  MemberVotes,
  {
    readonly cast: (vote: MemberVote) => Effect.Effect<void, DatabaseError>;
    readonly standings: (voteId: string, limit: number) => Effect.Effect<MemberStandings, DatabaseError>;
  }
>()("@would-you/database/repositories/MemberVotes") {
  static readonly layer = Layer.effect(
    MemberVotes,
    Effect.gen(function* () {
      const db = yield* Database;

      return MemberVotes.of({
        cast: ({ targetId, userId, voteId }) =>
          db
            .insert(memberVoteEntries)
            .values({ voteId, userId, targetId })
            .onConflictDoUpdate({
              target: [memberVoteEntries.voteId, memberVoteEntries.userId],
              set: { targetId },
            })
            .pipe(Effect.asVoid, operation("MemberVotes.cast")),
        standings: (voteId, limit) =>
          Effect.all({
            total: db
              .select({ count: count() })
              .from(memberVoteEntries)
              .where(eq(memberVoteEntries.voteId, voteId))
              .pipe(Effect.map(([row]) => row?.count ?? 0)),
            leaders: db
              .select({
                targetId: memberVoteEntries.targetId,
                votePrivacy: sql<boolean>`coalesce(${users.votePrivacy}, starts_with(${memberVoteEntries.targetId}, '${sql.raw(ANONYMOUS_USER_PREFIX)}'))`,
                votes: sql<number>`count(*)::int`,
                rank: sql<number>`(rank() OVER (ORDER BY count(*) DESC))::int`,
              })
              .from(memberVoteEntries)
              .leftJoin(users, eq(users.userId, memberVoteEntries.targetId))
              .where(eq(memberVoteEntries.voteId, voteId))
              .groupBy(memberVoteEntries.targetId, users.votePrivacy)
              .orderBy(sql`count(*) DESC`, sql`min(${memberVoteEntries.position})`)
              .limit(limit),
          }).pipe(operation("MemberVotes.standings")),
      });
    }),
  );
}
