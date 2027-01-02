import { Context, Effect, Layer, Option, Redacted, Stream } from "effect";
import { type Document, MongoClient } from "mongodb";
import { MigrationConfig } from "../config/migration-config.ts";
import { MongoError } from "../errors/migration-errors.ts";
import type { MongoDocument } from "../types/mongo-document.ts";

export class Mongo extends Context.Service<
  Mongo,
  {
    readonly read: (collection: string, filter?: Document) => Stream.Stream<MongoDocument, MongoError>;
    readonly count: (collection: string) => Effect.Effect<number, MongoError>;
    readonly sum: (collection: string, expression: unknown) => Effect.Effect<number, MongoError>;
  }
>()("@would-you/migrate/services/Mongo") {
  static readonly layer = Layer.effect(
    Mongo,
    Effect.gen(function* () {
      const { mongoUrl, mongoDatabase } = yield* MigrationConfig;
      const attempt = <A>(operation: string, run: () => Promise<A>) =>
        Effect.tryPromise({ try: run, catch: (cause) => new MongoError({ operation, cause }) });

      const client = yield* Effect.acquireRelease(
        attempt("connect", () =>
          new MongoClient(Redacted.value(mongoUrl), { readPreference: "secondaryPreferred" }).connect(),
        ),
        (connected) => Effect.promise(() => connected.close()),
      );
      const database = client.db(Option.getOrUndefined(mongoDatabase));

      return Mongo.of({
        read: (collection, filter = {}) =>
          Stream.fromAsyncIterable(
            database.collection(collection).find(filter, { batchSize: 2000 }).sort({ _id: 1 }),
            (cause) => new MongoError({ operation: `read ${collection}`, cause }),
          ),
        count: (collection) =>
          attempt(`count ${collection}`, () => database.collection(collection).countDocuments()),
        sum: (collection, expression) =>
          attempt(`sum ${collection}`, async () => {
            const [result] = await database
              .collection(collection)
              .aggregate<{ total: number }>([{ $group: { _id: null, total: { $sum: expression } } }])
              .toArray();
            return result?.total ?? 0;
          }),
      });
    }),
  );
}
