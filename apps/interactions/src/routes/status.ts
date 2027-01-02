import { Database } from "@would-you/database";
import { sql } from "drizzle-orm";
import { Effect } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";

export const StatusRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const db = yield* Database;

    yield* router.add(
      "GET",
      "/health",
      db.execute(sql`SELECT 1`).pipe(
        Effect.as(HttpServerResponse.jsonUnsafe({ healthy: true })),
        Effect.timeout("2 seconds"),
        Effect.catch(() =>
          Effect.succeed(HttpServerResponse.jsonUnsafe({ healthy: false }, { status: 503 })),
        ),
      ),
    );
  }),
);
