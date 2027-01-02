import { PgClient } from "@effect/sql-pg";
import { Effect, Redacted } from "effect";
import { SqlClient } from "effect/sql";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createConsentBackend, migrateConsent } from "../src/index.ts";

const base = process.env.TEST_DATABASE_URL ?? "postgres://would_you:would_you@127.0.0.1:55432/would_you";
const name = `test_${crypto.randomUUID().replaceAll("-", "")}`;
const url = new URL(base);
url.pathname = `/${name}`;

const query = <A>(target: string, run: (sql: SqlClient.SqlClient) => Effect.Effect<A, unknown>) =>
  Effect.runPromise(
    Effect.flatMap(SqlClient.SqlClient, run).pipe(
      Effect.provide(PgClient.layer({ url: Redacted.make(target), maxConnections: 1 })),
      Effect.scoped,
    ),
  );

let backend: ReturnType<typeof createConsentBackend>;

const init = async (headers: Record<string, string>) => {
  const response = await backend.handler(new Request("https://wouldyoubot.gg/api/c15t/init", { headers }));
  expect(response.status).toBe(200);
  return JSON.stringify(await response.json());
};

beforeAll(async () => {
  await query(base, (sql) => sql`CREATE DATABASE ${sql(name)}`);
  await migrateConsent(url.toString());
  await migrateConsent(url.toString());
  backend = createConsentBackend(url.toString());
});

afterAll(async () => {
  await backend?.dispose();
  await query(base, (sql) => sql`DROP DATABASE ${sql(name)} WITH (FORCE)`);
});

describe("consent backend", () => {
  it("is ready after the migration", async () => {
    const response = await backend.handler(new Request("https://wouldyoubot.gg/api/c15t/status"));
    expect(response.status).toBe(200);
  });

  it("keeps its tables out of the public schema", async () => {
    const rows = await query(
      url.toString(),
      (sql) => sql<{ table_schema: string }>`
        SELECT DISTINCT table_schema FROM information_schema.tables
        WHERE table_schema NOT IN ('pg_catalog', 'information_schema')`,
    );
    expect(rows.map((row) => row.table_schema)).toEqual(["c15t"]);
  });

  it("asks visitors in Europe and when the country is unknown", async () => {
    expect(await init({ "cf-ipcountry": "DE" })).toContain("europe_opt_in");
    expect(await init({})).toContain("europe_opt_in");
  });

  it("does not ask visitors elsewhere", async () => {
    expect(await init({ "cf-ipcountry": "JP" })).toContain("world_opt_out_no_prompt");
  });
});
