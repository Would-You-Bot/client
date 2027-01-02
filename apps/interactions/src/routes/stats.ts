import { GatewayShards } from "@would-you/database";
import { Effect } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";

const CACHED_FOR = "30 seconds";

const PUBLIC_HEADERS = {
  "access-control-allow-origin": "*",
  "cache-control": "public, max-age=60, stale-while-revalidate=600, stale-if-error=86400",
};

const unavailable = HttpServerResponse.jsonUnsafe(
  { error: "The server count is not available right now" },
  { status: 503, headers: { "access-control-allow-origin": "*", "cache-control": "no-store" } },
);

export const StatsRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const shards = yield* GatewayShards;
    const respond = yield* shards.list.pipe(
      Effect.map((reports) => {
        const serverCount = reports.reduce((total, { guildCount }) => total + guildCount, 0);
        if (serverCount === 0) return unavailable;
        const updatedAt = new Date(Math.max(...reports.map((report) => report.updatedAt.getTime())));
        return HttpServerResponse.jsonUnsafe(
          { serverCount, shardCount: reports.length, updatedAt: updatedAt.toISOString() },
          { headers: PUBLIC_HEADERS },
        );
      }),
      Effect.cachedWithTTL(CACHED_FOR),
    );

    yield* router.add(
      "GET",
      "/api/stats",
      respond.pipe(
        Effect.catch((error) =>
          Effect.logError("The server count could not be read", error).pipe(Effect.as(unavailable)),
        ),
      ),
    );
  }),
);
