import type { APIInteraction } from "discord-api-types/v10";
import { Effect } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { InteractionVerifier } from "../services/interaction-verifier.ts";
import { Interactions } from "../services/interactions.ts";

export const InteractionRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const verifier = yield* InteractionVerifier;
    const interactions = yield* Interactions;

    yield* router.add(
      "POST",
      "/interactions",
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        const body = yield* request.text;
        const genuine = yield* verifier.verify({
          signature: request.headers["x-signature-ed25519"] ?? null,
          timestamp: request.headers["x-signature-timestamp"] ?? null,
          body,
        });
        if (!genuine) return HttpServerResponse.text("Invalid request signature", { status: 401 });
        const interaction: APIInteraction = JSON.parse(body);
        return HttpServerResponse.jsonUnsafe(yield* interactions.handle(interaction));
      }),
    );
  }),
);
