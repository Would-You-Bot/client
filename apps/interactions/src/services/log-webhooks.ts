import type { RESTPostAPIWebhookWithTokenJSONBody } from "discord-api-types/v10";
import { Context, Effect, Layer, Redacted } from "effect";
import { parseWebhookUrl } from "../utils/webhook-url.ts";
import { Discord } from "./discord.ts";

export class LogWebhooks extends Context.Service<
  LogWebhooks,
  {
    readonly post: (
      webhook: Redacted.Redacted<string> | null,
      body: RESTPostAPIWebhookWithTokenJSONBody,
    ) => Effect.Effect<void>;
  }
>()("@would-you/interactions/services/LogWebhooks") {
  static readonly layer = Layer.effect(
    LogWebhooks,
    Effect.gen(function* () {
      const { call, localize } = yield* Discord;
      return LogWebhooks.of({
        post: (webhook, body) => {
          const target = webhook === null ? null : parseWebhookUrl(Redacted.value(webhook));
          return target === null
            ? Effect.void
            : call("logWebhook", (api) =>
                api.webhooks.execute(target.id, target.token, { ...localize(body), with_components: true }),
              ).pipe(
                Effect.asVoid,
                Effect.catch((error) => Effect.logWarning("A log message could not be posted", error)),
              );
        },
      });
    }),
  );
}
