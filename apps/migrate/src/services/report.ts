import { Context, Effect, Layer } from "effect";
import type { Note, TableName } from "../types/rows.ts";

export type CountedNote = Note & { readonly count: number };

export class Report extends Context.Service<
  Report,
  {
    readonly add: (notes: ReadonlyArray<Note>) => Effect.Effect<void>;
    readonly skipped: (table: TableName) => Effect.Effect<number>;
    readonly list: Effect.Effect<ReadonlyArray<CountedNote>>;
  }
>()("@would-you/migrate/services/Report") {
  static readonly layer = Layer.sync(Report, () => {
    const counted = new Map<string, CountedNote>();
    return Report.of({
      add: (notes) =>
        Effect.sync(() => {
          for (const note of notes) {
            const key = `${note.kind}\n${note.table}\n${note.reason}`;
            counted.set(key, { ...note, count: (counted.get(key)?.count ?? 0) + 1 });
          }
        }),
      skipped: (table) =>
        Effect.sync(() =>
          [...counted.values()]
            .filter((note) => note.kind === "skipped" && note.table === table)
            .reduce((total, note) => total + note.count, 0),
        ),
      list: Effect.sync(() => [...counted.values()].toSorted((left, right) => right.count - left.count)),
    });
  });
}
