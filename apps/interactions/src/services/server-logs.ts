import type { GuildSummary } from "@would-you/events";
import type { RESTPostAPIWebhookWithTokenJSONBody } from "discord-api-types/v10";
import { Context, Effect, Layer, Redacted } from "effect";
import { privateServerLog, publicServerLog, type ServerChange } from "../cards/server-log.ts";
import { AppConfig } from "../config/app-config.ts";
import { parseWebhookUrl } from "../utils/webhook-url.ts";
import { Discord } from "./discord.ts";

export class ServerLogs extends Context.Service<
  ServerLogs,
  {
    readonly post: (change: ServerChange, server: GuildSummary, serverCount: number) => Effect.Effect<void>;
  }
>()("@would-you/interactions/services/ServerLogs") {
  static readonly layer = Layer.effect(
    ServerLogs,
    Effect.gen(function* () {
      const { guildLogWebhook, privateLogWebhook } = yield* AppConfig;
      const { call, localize } = yield* Discord;

      const execute = (
        webhook: Redacted.Redacted<string> | null,
        body: RESTPostAPIWebhookWithTokenJSONBody,
      ) => {
        const target = webhook === null ? null : parseWebhookUrl(Redacted.value(webhook));
        return target === null
          ? Effect.void
          : call("serverLog", (api) => api.webhooks.execute(target.id, target.token, localize(body))).pipe(
              Effect.asVoid,
              Effect.catch((error) => Effect.logWarning("A server log could not be posted", error)),
            );
      };

      return ServerLogs.of({
        post: (change, server, serverCount) =>
          Effect.all(
            [
              execute(privateLogWebhook, privateServerLog(change, server)),
              execute(guildLogWebhook, publicServerLog(change, server, serverCount)),
            ],
            { discard: true, concurrency: 2 },
          ),
      });
    }),
  );
}
