import { Database, GatewayShards } from "@would-you/database";
import { sql } from "drizzle-orm";
import { Effect } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { AppConfig } from "../config/app-config.ts";
import { matchesSecret } from "../utils/authorization.ts";

export const StatusRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const { statusSecret } = yield* AppConfig;
    const shards = yield* GatewayShards;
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

    yield* router.add(
      "GET",
      "/api/status",
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        if (!matchesSecret(request.headers.authorization, statusSecret)) {
          return HttpServerResponse.jsonUnsafe({ error: "Unauthorized" }, { status: 401 });
        }
        const reports = yield* shards.list;
        return HttpServerResponse.jsonUnsafe(
          reports.map(({ guildCount, memberCount, ping, shardId, status }) => ({
            id: shardId,
            status,
            ping,
            guilds: guildCount,
            members: memberCount,
          })),
        );
      }).pipe(
        Effect.catch((error) =>
          Effect.logError("The status could not be read", error).pipe(
            Effect.as(HttpServerResponse.jsonUnsafe({ error: "Failed to fetch stats" }, { status: 500 })),
          ),
        ),
      ),
    );
  }),
);
