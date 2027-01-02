import { ANONYMOUS_USER_PREFIX } from "@would-you/domain";
import { sql } from "drizzle-orm";
import { Context, Effect, Layer } from "effect";
import { Database } from "../database.ts";
import type { DatabaseError } from "../errors/database-error.ts";
import { higherLowerGames, voteEntries, votes } from "../schema/index.ts";
import { operation } from "../utils/query.ts";

const BATCH_SIZE = 5000;

const anonymousId = sql`${ANONYMOUS_USER_PREFIX}::text || gen_random_uuid()`;
const named = (column: typeof voteEntries.userId | typeof higherLowerGames.creatorId) =>
  sql`NOT starts_with(${column}, ${ANONYMOUS_USER_PREFIX})`;

export class VoterPrivacy extends Context.Service<
  VoterPrivacy,
  { readonly forgetBefore: (date: Date) => Effect.Effect<number, DatabaseError> }
>()("@would-you/database/repositories/VoterPrivacy") {
  static readonly layer = Layer.effect(
    VoterPrivacy,
    Effect.gen(function* () {
      const db = yield* Database;

      const forgetVoters = (before: string) => sql`
        UPDATE vote_entries SET user_id = ${anonymousId}
        WHERE (vote_id, user_id) IN (
          SELECT ${voteEntries.voteId}, ${voteEntries.userId}
          FROM ${voteEntries} JOIN ${votes} ON ${votes.id} = ${voteEntries.voteId}
          WHERE ${votes.createdAt} < ${before}::timestamptz AND ${named(voteEntries.userId)}
          LIMIT ${BATCH_SIZE}
        )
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

      const inBatches = Effect.fnUntraced(function* (statement: ReturnType<typeof forgetVoters>) {
        let total = 0;
        let changed: number;
        do {
          changed = (yield* db.execute(statement)).rows.length;
          total += changed;
        } while (changed === BATCH_SIZE);
        return total;
      });

      return VoterPrivacy.of({
        forgetBefore: (date) =>
          Effect.all([
            inBatches(forgetVoters(date.toISOString())),
            inBatches(forgetPlayers(date.toISOString())),
          ]).pipe(
            Effect.map(([voters, players]) => voters + players),
            operation("VoterPrivacy.forgetBefore"),
          ),
      });
    }),
  );
}
