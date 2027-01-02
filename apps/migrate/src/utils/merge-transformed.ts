import type { RowsByTable, TableName, Transformed } from "../types/rows.ts";

export const mergeTransformed = (items: ReadonlyArray<Transformed>): Transformed => {
  const rows: Partial<Record<TableName, Array<unknown>>> = {};
  for (const item of items) {
    for (const [table, added] of Object.entries(item.rows) as Array<[TableName, ReadonlyArray<unknown>]>) {
      const existing = rows[table] ?? [];
      for (const row of added) existing.push(row);
      rows[table] = existing;
    }
  }
  return { rows: rows as RowsByTable, notes: items.flatMap((item) => item.notes) };
};
