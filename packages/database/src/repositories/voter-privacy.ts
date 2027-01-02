import { ANONYMOUS_USER_PREFIX } from "@would-you/domain";
import { type SQL, sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { higherLowerGames, memberVoteEntries, voteEntries, votes } from "../schema/index.ts";
import { operation } from "../utils/query.ts";

const BATCH_SIZE = 5000;

const anonymousId = sql`${ANONYMOUS_USER_PREFIX}::text || gen_random_uuid()`;

type VoterTable = typeof voteEntries | typeof memberVoteEntries;
type PersonColumn =
  VoterTable["userId"] | typeof memberVoteEntries.targetId | typeof higherLowerGames.creatorId;

const named = (column: PersonColumn) => sql`NOT starts_with(${column}, ${ANONYMOUS_USER_PREFIX})`;

export class VoterPrivacy extends Context.Service<
  VoterPrivacy,
  { readonly forgetBefore: (date: Date) => Effect.Effect<number, DatabaseError> }
>()("@would-you/database/repositories/VoterPrivacy") {
  static readonly layer = Layer.effect(
    VoterPrivacy,
    Effect.gen(function* () {
      const db = yield* Database;

      const forgetVoters = (table: VoterTable, before: string) => sql`
        UPDATE ${table} SET user_id = ${anonymousId}
        WHERE (vote_id, user_id) IN (
          SELECT ${table.voteId}, ${table.userId}
          FROM ${table} JOIN ${votes} ON ${votes.id} = ${table.voteId}
          WHERE ${votes.createdAt} < ${before}::timestamptz AND ${named(table.userId)}
          LIMIT ${BATCH_SIZE}
        )
        RETURNING 1`;

      const forgetTargets = (before: string) => sql`
        WITH people AS (
          SELECT DISTINCT ${memberVoteEntries.voteId}, ${memberVoteEntries.targetId}
          FROM ${memberVoteEntries} JOIN ${votes} ON ${votes.id} = ${memberVoteEntries.voteId}
          WHERE ${votes.createdAt} < ${before}::timestamptz AND ${named(memberVoteEntries.targetId)}
          LIMIT ${BATCH_SIZE}
        ), renamed AS MATERIALIZED (
          SELECT vote_id, target_id, ${anonymousId} AS alias FROM people
        )
        UPDATE ${memberVoteEntries} AS entry SET target_id = renamed.alias
        FROM renamed
        WHERE entry.vote_id = renamed.vote_id AND entry.target_id = renamed.target_id
        RETURNING 1`;

      const forgetPlayers = (before: string) => sql`
        UPDATE higher_lower_games SET creator_id = ${anonymousId}
        WHERE id IN (
          SELECT ${higherLowerGames.id} FROM ${higherLowerGames}
          WHERE ${higherLowerGames.finished} AND ${higherLowerGames.createdAt} < ${before}::timestamptz
            AND ${named(higherLowerGames.creatorId)}
          LIMIT ${BATCH_SIZE}
        )
        RETURNING 1`;

      const inBatches = Effect.fnUntraced(function* (statement: SQL) {
        let total = 0;
        let changed: number;
        do {
          changed = (yield* db.execute(statement)).rows.length;
          total += changed;
        } while (changed >= BATCH_SIZE);
        return total;
      });

      return VoterPrivacy.of({
        forgetBefore: (date) =>
          Effect.all([
            inBatches(forgetVoters(voteEntries, date.toISOString())),
            inBatches(forgetVoters(memberVoteEntries, date.toISOString())),
            inBatches(forgetTargets(date.toISOString())),
            inBatches(forgetPlayers(date.toISOString())),
          ]).pipe(
            Effect.map((changed) => changed.reduce((total, count) => total + count, 0)),
            operation("VoterPrivacy.forgetBefore"),
          ),
      });
    }),
  );
}
