import { processOnce, WebhookReceipts, WebhookVerifier } from "@webhook-sdk/core";
import { GATEWAY_EVENTS_PATH, gatewayEvents, InteractionCreated, ShardsReported } from "@would-you/events";
import { Effect } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { AppConfig } from "../config/app-config.ts";
import { GatewayEvents } from "../services/gateway-events.ts";

const REPEATABLE: ReadonlyArray<string> = [InteractionCreated.type, ShardsReported.type];
const respond = (status: number) => Effect.succeed(HttpServerResponse.empty({ status }));

export const GatewayRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const { forwardSecret } = yield* AppConfig;
    const verifier = yield* WebhookVerifier;
    const receipts = yield* WebhookReceipts;
    const { handle } = yield* GatewayEvents;

    yield* router.add(
      "POST",
      GATEWAY_EVENTS_PATH,
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        const event = yield* verifier.receive(gatewayEvents, {
          secret: forwardSecret,
          headers: request.headers,
          body: yield* request.text,
        });
        yield* REPEATABLE.includes(event.type)
          ? handle(event)
          : processOnce({ id: event.id, source: "gateway" }, handle(event)).pipe(
              Effect.provideService(WebhookReceipts, receipts),
            );
        return HttpServerResponse.empty({ status: 204 });
      }).pipe(
        Effect.catchTags({
          SignatureError: () => respond(401),
          InvalidPayload: () => respond(400),
          UnknownEventType: () => respond(204),
          AlreadyProcessing: () => respond(409),
        }),
        Effect.catchCause((cause) =>
          Effect.logError("A gateway event could not be handled", cause).pipe(Effect.andThen(respond(500))),
        ),
      ),
    );
  }),
);
