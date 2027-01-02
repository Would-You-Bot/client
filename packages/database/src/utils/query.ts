import { Effect } from "effect";
import { DatabaseError } from "../errors/database-error.ts";

export const operation =
  (name: string) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, DatabaseError, R> =>
    effect.pipe(
      Effect.mapError((cause) => new DatabaseError({ operation: name, cause })),
      Effect.withSpan(name),
    );

export const firstOrNull = <A>(rows: ReadonlyArray<A>): A | null => rows[0] ?? null;
