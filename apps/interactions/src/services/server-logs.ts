import type { GuildSummary } from "@would-you/events";
import { Context, Effect, Layer } from "effect";
import { privateServerLog, publicServerLog, type ServerChange } from "../cards/server-log.ts";
import { AppConfig } from "../config/app-config.ts";
import { LogWebhooks } from "./log-webhooks.ts";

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
      const logs = yield* LogWebhooks;
      return ServerLogs.of({
        post: (change, server, serverCount) =>
          Effect.all(
            [
              logs.post(privateLogWebhook, privateServerLog(change, server)),
              logs.post(guildLogWebhook, publicServerLog(change, server, serverCount)),
            ],
            { discard: true, concurrency: 2 },
          ),
      });
    }),
  );
}
