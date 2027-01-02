import {
  ANONYMOUS_USER_PREFIX,
  type Vote,
  type VoteCounts,
  type VoteOption,
  type Voter,
} from "@would-you/domain";
import { and, asc, eq, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { users, voteEntries, votes } from "../schema/index.ts";
import { firstOrNull, operation } from "../utils/query.ts";

const countOption = (option: VoteOption) =>
  sql<number>`(count(*) FILTER (WHERE ${eq(voteEntries.option, option)}))::int`;

export class Votes extends Context.Service<
  Votes,
  {
    readonly create: (vote: Vote) => Effect.Effect<void, DatabaseError>;
    readonly find: (id: string) => Effect.Effect<Vote | null, DatabaseError>;
    readonly cast: (
      voteId: string,
      userId: string,
      option: VoteOption,
    ) => Effect.Effect<VoteCounts, DatabaseError>;
    readonly counts: (voteId: string) => Effect.Effect<VoteCounts, DatabaseError>;
    readonly voters: (
      voteId: string,
      option: VoteOption,
      page: { readonly limit: number; readonly offset: number },
    ) => Effect.Effect<ReadonlyArray<Voter>, DatabaseError>;
  }
>()("@would-you/database/repositories/Votes") {
  static readonly layer = Layer.effect(
    Votes,
    Effect.gen(function* () {
      const db = yield* Database;

      const counts = (voteId: string) =>
        db
          .select({ one: countOption("one"), two: countOption("two") })
          .from(voteEntries)
          .where(eq(voteEntries.voteId, voteId))
          .pipe(Effect.map(([row]) => row ?? { one: 0, two: 0 }));

      return Votes.of({
        create: (vote) => db.insert(votes).values(vote).pipe(Effect.asVoid, operation("Votes.create")),
        find: (id) =>
          db
            .select({
              id: votes.id,
              guildId: votes.guildId,
              channelId: votes.channelId,
              type: votes.type,
              question: votes.question,
            })
            .from(votes)
            .where(eq(votes.id, id))
            .pipe(Effect.map(firstOrNull), operation("Votes.find")),
        cast: (voteId, userId, option) =>
          db
            .insert(voteEntries)
            .values({ voteId, userId, option })
            .onConflictDoUpdate({ target: [voteEntries.voteId, voteEntries.userId], set: { option } })
            .pipe(Effect.andThen(counts(voteId)), operation("Votes.cast")),
        counts: (voteId) => counts(voteId).pipe(operation("Votes.counts")),
        voters: (voteId, option, { limit, offset }) =>
          db
            .select({
              userId: voteEntries.userId,
              votePrivacy: sql<boolean>`coalesce(${users.votePrivacy}, starts_with(${voteEntries.userId}, ${ANONYMOUS_USER_PREFIX}))`,
            })
            .from(voteEntries)
            .leftJoin(users, eq(users.userId, voteEntries.userId))
            .where(and(eq(voteEntries.voteId, voteId), eq(voteEntries.option, option)))
            .orderBy(asc(voteEntries.position))
            .limit(limit)
            .offset(offset)
            .pipe(operation("Votes.voters")),
      });
    }),
  );
}
