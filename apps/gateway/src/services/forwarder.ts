import { Signer, type WebhookEvent } from "@webhook-sdk/core";
import { GATEWAY_EVENTS_PATH, InteractionCreated, signEvent } from "@would-you/events";
import { Context, Duration, Effect, Layer, Schedule, type Schema } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { GatewayConfig } from "../config/gateway-config.ts";

const INTERACTION_TIMEOUT = Duration.seconds(2.5);

const patientRetry = Schedule.min([Schedule.exponential("500 millis"), Schedule.spaced("30 seconds")]);

export class Forwarder extends Context.Service<
  Forwarder,
  {
    readonly forward: <Type extends string, Data extends Schema.ConstraintCodec<unknown, unknown>>(
      event: WebhookEvent<Type, Data>,
      id: string,
      data: Data["Type"],
    ) => Effect.Effect<void>;
  }
>()("@would-you/gateway/services/Forwarder") {
  static readonly layerNoDeps = Layer.effect(
    Forwarder,
    Effect.gen(function* () {
      const { forwardSecret, interactionsUrl } = yield* GatewayConfig;
      const signer = yield* Signer;
      const client = (yield* HttpClient.HttpClient).pipe(
        HttpClient.mapRequest(HttpClientRequest.prependUrl(interactionsUrl)),
        HttpClient.filterStatusOk,
      );

      return Forwarder.of({
        forward: (event, id, data) => {
          const attempt = signEvent(event, id, data, forwardSecret).pipe(
            Effect.provideService(Signer, signer),
            Effect.flatMap(({ headers, body }) =>
              HttpClientRequest.post(GATEWAY_EVENTS_PATH).pipe(
                HttpClientRequest.bodyText(body, "application/json"),
                HttpClientRequest.setHeaders(headers),
                client.execute,
              ),
            ),
            Effect.scoped,
            Effect.timeout("10 seconds"),
          );
          const delivered =
            event.type === InteractionCreated.type
              ? attempt.pipe(
                  Effect.retry({ times: 3, schedule: Schedule.spaced("150 millis") }),
                  Effect.timeout(INTERACTION_TIMEOUT),
                )
              : attempt.pipe(Effect.retry({ times: 20, schedule: patientRetry }));
          return delivered.pipe(
            Effect.asVoid,
            Effect.catchCause((cause) => Effect.logError("An event could not be forwarded", cause)),
            Effect.annotateLogs({ event: event.type, id }),
            Effect.withSpan("Forwarder.forward", { attributes: { event: event.type } }),
          );
        },
      });
    }),
  );

  static readonly layer = this.layerNoDeps.pipe(Layer.provide([Signer.layer, FetchHttpClient.layer]));
}
