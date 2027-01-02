import { type SQL, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

export const excluded = <A extends PgColumn>(column: A): SQL<A["_"]["data"]> =>
  sql`excluded.${sql.identifier(column.name)}`;
