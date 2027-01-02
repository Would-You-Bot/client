import { GatewayShards } from "@would-you/database";
import { Context, Effect, Layer, Redacted } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { AppConfig } from "../config/app-config.ts";
import { PRODUCTION_APPLICATION_ID } from "../constants/discord.ts";
import { TOPGG_STATS_URL } from "../constants/links.ts";
import { serverIconUrl } from "../utils/images.ts";

const FEATURED_SERVERS_KEY = "server_count";

export class Directories extends Context.Service<
  Directories,
  {
    readonly postServerCount: Effect.Effect<void>;
    readonly publishFeaturedServers: Effect.Effect<void>;
  }
>()("@would-you/interactions/services/Directories") {
  static readonly layer = Layer.effect(
    Directories,
    Effect.gen(function* () {
      const { applicationId, redis, topggToken } = yield* AppConfig;
      const shards = yield* GatewayShards;
      const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
      const isProduction = applicationId === PRODUCTION_APPLICATION_ID;

      const warn = (message: string) => Effect.catch((error: unknown) => Effect.logWarning(message, error));

      const postServerCount =
        topggToken === null || !isProduction
          ? Effect.void
          : shards.guildCount.pipe(
              Effect.flatMap((count) =>
                count === 0
                  ? Effect.void
                  : HttpClientRequest.post(TOPGG_STATS_URL).pipe(
                      HttpClientRequest.setHeader("authorization", Redacted.value(topggToken)),
                      HttpClientRequest.bodyJsonUnsafe({ server_count: count }),
                      client.execute,
                      Effect.scoped,
                      Effect.asVoid,
                    ),
              ),
              warn("The server count could not be sent to top.gg"),
            );

      const publishFeaturedServers =
        redis === null || !isProduction
          ? Effect.void
          : shards.list.pipe(
              Effect.map((reports) =>
                reports.flatMap(({ featuredGuilds }) =>
                  featuredGuilds.map((guild) => ({
                    id: guild.id,
                    name: guild.name,
                    features: guild.features,
                    memberCount: guild.memberCount,
                    iconURL: serverIconUrl(guild) ?? null,
                    vanityURLCode: guild.vanityUrlCode,
                  })),
                ),
              ),
              Effect.flatMap((servers) =>
                servers.length === 0
                  ? Effect.void
                  : HttpClientRequest.post(redis.url).pipe(
                      HttpClientRequest.bearerToken(redis.token),
                      HttpClientRequest.bodyJsonUnsafe([
                        "SET",
                        FEATURED_SERVERS_KEY,
                        JSON.stringify(servers),
                      ]),
                      client.execute,
                      Effect.scoped,
                      Effect.asVoid,
                    ),
              ),
              warn("The featured servers could not be published"),
            );

      return Directories.of({ postServerCount, publishFeaturedServers });
    }),
  ).pipe(Layer.provide(FetchHttpClient.layer));
}
