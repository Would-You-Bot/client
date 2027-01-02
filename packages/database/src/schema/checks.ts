import { type SQL, type SQLWrapper, sql } from "drizzle-orm";

const literals = (values: ReadonlyArray<string>): SQL =>
  sql.raw(values.map((value) => `'${value.replaceAll("'", "''")}'`).join(", "));

export const isOneOf = (column: SQLWrapper, values: ReadonlyArray<string>): SQL =>
  sql`${column} IN (${literals(values)})`;

export const onlyContains = (column: SQLWrapper, values: ReadonlyArray<string>): SQL =>
  sql`${column} <@ ARRAY[${literals(values)}]::text[]`;
