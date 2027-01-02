import type { Game, Language, LeaderboardRow, User } from "@would-you/domain";
import { and, asc, count, desc, eq, gt, not, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { guildScores, userGameStats, users } from "../schema/index.ts";
import { excluded } from "../utils/excluded.ts";
import { firstOrNull, operation } from "../utils/query.ts";

export type StatColumn = "commandUses" | "replayUses" | "yesVotes" | "noVotes";

export class Users extends Context.Service<
  Users,
  {
    readonly find: (userId: string) => Effect.Effect<User | null, DatabaseError>;
    readonly setLanguage: (userId: string, language: Language) => Effect.Effect<void, DatabaseError>;
    readonly toggleVotePrivacy: (userId: string) => Effect.Effect<boolean, DatabaseError>;
    readonly countUse: (userId: string, game: Game, stat: StatColumn) => Effect.Effect<void, DatabaseError>;
    readonly recordScore: (
      userId: string,
      guildId: string | null,
      score: number,
    ) => Effect.Effect<void, DatabaseError>;
    readonly leaderboard: (
      guildId: string | null,
      page: { readonly limit: number; readonly offset: number },
    ) => Effect.Effect<
      { readonly rows: ReadonlyArray<LeaderboardRow>; readonly total: number },
      DatabaseError
    >;
  }
>()("@would-you/database/repositories/Users") {
  static readonly layer = Layer.effect(
    Users,
    Effect.gen(function* () {
      const db = yield* Database;

      const globalScores = db
        .select({ userId: users.userId, score: users.higherLowerHighscore })
        .from(users)
        .where(gt(users.higherLowerHighscore, 0));

      const serverScores = (guildId: string) =>
        db
          .select({ userId: guildScores.userId, score: guildScores.score })
          .from(guildScores)
          .where(and(eq(guildScores.guildId, guildId), gt(guildScores.score, 0)));

      const scoresOf = (guildId: string | null) =>
        guildId === null ? globalScores.as("scores") : serverScores(guildId).as("scores");

      return Users.of({
        find: (userId) =>
          db
            .select({
              userId: users.userId,
              language: users.language,
              votePrivacy: users.votePrivacy,
              higherLowerHighscore: users.higherLowerHighscore,
            })
            .from(users)
            .where(eq(users.userId, userId))
            .pipe(Effect.map(firstOrNull), operation("Users.find")),
        setLanguage: (userId, language) =>
          db
            .insert(users)
            .values({ userId, language })
            .onConflictDoUpdate({ target: users.userId, set: { language, updatedAt: sql`now()` } })
            .pipe(Effect.asVoid, operation("Users.setLanguage")),
        toggleVotePrivacy: (userId) =>
          db
            .insert(users)
            .values({ userId, votePrivacy: true })
            .onConflictDoUpdate({
              target: users.userId,
              set: { votePrivacy: not(users.votePrivacy), updatedAt: sql`now()` },
            })
            .returning({ votePrivacy: users.votePrivacy })
            .pipe(
              Effect.map(([row]) => row?.votePrivacy ?? true),
              operation("Users.toggleVotePrivacy"),
            ),
        countUse: (userId, game, stat) =>
          db
            .insert(users)
            .values({ userId })
            .onConflictDoNothing()
            .pipe(
              Effect.andThen(
                db
                  .insert(userGameStats)
                  .values({ userId, game, [stat]: 1 })
                  .onConflictDoUpdate({
                    target: [userGameStats.userId, userGameStats.game],
                    set: { [stat]: sql`${userGameStats[stat]} + 1` },
                  }),
              ),
              Effect.asVoid,
              operation("Users.countUse"),
            ),
        recordScore: (userId, guildId, score) =>
          db
            .insert(users)
            .values({ userId, higherLowerHighscore: score })
            .onConflictDoUpdate({
              target: users.userId,
              set: {
                higherLowerHighscore: sql`greatest(${users.higherLowerHighscore}, ${excluded(users.higherLowerHighscore)})`,
              },
            })
            .pipe(
              Effect.andThen(
                guildId === null
                  ? Effect.void
                  : db
                      .insert(guildScores)
                      .values({ guildId, userId, score })
                      .onConflictDoUpdate({
                        target: [guildScores.guildId, guildScores.userId],
                        set: { score: sql`greatest(${guildScores.score}, ${excluded(guildScores.score)})` },
                      }),
              ),
              Effect.asVoid,
              operation("Users.recordScore"),
            ),
        leaderboard: (guildId, { limit, offset }) => {
          const scores = scoresOf(guildId);
          const page = db
            .select({
              userId: scores.userId,
              score: scores.score,
              rank: sql<number>`(rank() OVER (ORDER BY ${scores.score} DESC))::int`.as("rank"),
            })
            .from(scores)
            .orderBy(desc(scores.score), asc(scores.userId))
            .limit(limit)
            .offset(offset)
            .as("page");
          return Effect.all({
            rows: db
              .select({
                userId: page.userId,
                score: page.score,
                rank: page.rank,
                votePrivacy: sql<boolean>`coalesce(${users.votePrivacy}, false)`,
              })
              .from(page)
              .leftJoin(users, eq(users.userId, page.userId))
              .orderBy(asc(page.rank), asc(page.userId)),
            total: db
              .select({ count: count() })
              .from(scores)
              .pipe(Effect.map(([row]) => row?.count ?? 0)),
          }).pipe(operation("Users.leaderboard"));
        },
      });
    }),
  );
}
