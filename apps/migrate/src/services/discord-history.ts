import { Clock, Context, Effect, Layer, Redacted, Schedule, Schema } from "effect";
import { DiscordConfig } from "../config/discord-config.ts";
import {
  LOST_CHANNEL_STATUSES,
  MAX_RATE_LIMITS,
  PAGE_SIZE,
  RATE_LIMIT_PAUSE_MS,
  REQUEST_ATTEMPTS,
  REQUEST_SPACING_MS,
  REQUEST_TIMEOUT,
} from "../constants/question-import.ts";
import { DiscordStopped, DiscordUnavailable } from "../errors/discord-errors.ts";
import { DiscordMessage } from "../schemas/discord-message.ts";
import type { MessagePage } from "../types/question-import.ts";

const decodeMessages = Schema.decodeUnknownEffect(Schema.Array(DiscordMessage));

const headerSeconds = (response: Response, name: string) => Number(response.headers.get(name) ?? 0) || 0;

export class DiscordHistory extends Context.Service<
  DiscordHistory,
  {
    readonly after: (
      channelId: string,
      messageId: string,
    ) => Effect.Effect<MessagePage, DiscordStopped | DiscordUnavailable>;
  }
>()("@would-you/migrate/services/DiscordHistory") {
  static readonly layer = Layer.effect(
    DiscordHistory,
    Effect.gen(function* () {
      const { apiUrl, token } = yield* DiscordConfig;
      const headers = { authorization: `Bot ${Redacted.value(token)}` };
      let nextRequestAt = 0;
      let rateLimits = 0;

      const waitForTurn = Effect.gen(function* () {
        let now = yield* Clock.currentTimeMillis;
        while (now < nextRequestAt) {
          yield* Effect.sleep(nextRequestAt - now);
          now = yield* Clock.currentTimeMillis;
        }
        nextRequestAt = now + REQUEST_SPACING_MS;
      });

      const pause = Effect.fnUntraced(function* (seconds: number) {
        const until = (yield* Clock.currentTimeMillis) + seconds * 1000;
        nextRequestAt = Math.max(nextRequestAt, until);
      });

      const rateLimited = Effect.fnUntraced(function* (response: Response) {
        rateLimits += 1;
        if (rateLimits >= MAX_RATE_LIMITS) {
          return yield* new DiscordStopped({ message: `Discord limited us ${rateLimits} times` });
        }
        const seconds = Math.max(headerSeconds(response, "retry-after"), RATE_LIMIT_PAUSE_MS / 1000);
        yield* Effect.logWarning(`Discord asked us to slow down, waiting ${seconds} seconds`);
        yield* pause(seconds);
        return yield* new DiscordUnavailable({ message: "Rate limited" });
      });

      const request = Effect.fnUntraced(function* (channelId: string, messageId: string) {
        yield* waitForTurn;
        const url = `${apiUrl}/v10/channels/${channelId}/messages?limit=${PAGE_SIZE}&after=${messageId}`;
        const response = yield* Effect.tryPromise({
          try: (signal) => fetch(url, { headers, signal }),
          catch: (cause) => new DiscordUnavailable({ message: String(cause) }),
        }).pipe(
          Effect.timeoutOrElse({
            duration: REQUEST_TIMEOUT,
            orElse: () => Effect.fail(new DiscordUnavailable({ message: "No answer" })),
          }),
        );
        if (response.status === 401) return yield* new DiscordStopped({ message: "The token was refused" });
        if (response.status === 429) return yield* rateLimited(response);
        if (LOST_CHANNEL_STATUSES.has(response.status)) return { status: response.status, messages: [] };
        if (!response.ok) return yield* new DiscordUnavailable({ message: `Status ${response.status}` });
        if (response.headers.get("x-ratelimit-remaining") === "0") {
          yield* pause(headerSeconds(response, "x-ratelimit-reset-after"));
        }
        const messages = yield* Effect.tryPromise(() => response.json()).pipe(
          Effect.flatMap(decodeMessages),
          Effect.mapError((cause) => new DiscordUnavailable({ message: String(cause).slice(0, 200) })),
        );
        return { status: response.status, messages };
      });

      return DiscordHistory.of({
        after: (channelId, messageId) =>
          request(channelId, messageId).pipe(
            Effect.retry({
              times: REQUEST_ATTEMPTS - 1,
              schedule: Schedule.exponential("2 seconds"),
              while: (error) => error._tag === "DiscordUnavailable",
            }),
          ),
      });
    }),
  );
}
