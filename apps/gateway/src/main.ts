import { createServer } from "node:http";
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { GatewayConfig } from "./config/gateway-config.ts";
import { Forwarder } from "./services/forwarder.ts";
import { Shards } from "./services/shards.ts";

const HealthRoute = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const shards = yield* Shards;
    yield* router.add(
      "GET",
      "/health",
      shards.ready.pipe(
        Effect.map((ready) => HttpServerResponse.jsonUnsafe({ ready }, { status: ready ? 200 : 503 })),
      ),
    );
  }),
);

const ServerLive = Layer.unwrap(
  GatewayConfig.pipe(Effect.map(({ port }) => NodeHttpServer.layer(createServer, { port }))),
);

HttpRouter.serve(HealthRoute).pipe(
  Layer.provide([ServerLive, Shards.layer]),
  Layer.provide(Forwarder.layer),
  Layer.launch,
  NodeRuntime.runMain,
);
