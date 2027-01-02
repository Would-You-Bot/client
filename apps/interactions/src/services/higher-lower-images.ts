import { GlobalFonts, loadImage } from "@napi-rs/canvas";
import { FONTS, type FontName, fontPath } from "@would-you/content";
import { Cache, Context, Effect, Layer, Semaphore } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import { PICTURE_QUALITY } from "../constants/higher-lower-image.ts";
import { HIGHER_LOWER_IMAGE_URL } from "../constants/links.ts";
import { ServiceError } from "../errors/service-error.ts";
import type { HigherLowerPicture } from "../types/higher-lower.ts";
import { drawRound } from "../utils/canvas/draw-round.ts";

const FALLBACK_IMAGE = "error";
const PARALLEL_DRAWINGS = 4;
const failed = (cause: unknown) => new ServiceError({ service: "HigherLowerImages", cause });

export class HigherLowerImages extends Context.Service<
  HigherLowerImages,
  {
    readonly render: (picture: HigherLowerPicture) => Effect.Effect<Buffer, ServiceError>;
  }
>()("@would-you/interactions/services/HigherLowerImages") {
  static readonly layer = Layer.effect(
    HigherLowerImages,
    Effect.gen(function* () {
      for (const name of Object.keys(FONTS) as FontName[]) GlobalFonts.registerFromPath(fontPath(name), name);
      const client = (yield* HttpClient.HttpClient).pipe(
        HttpClient.filterStatusOk,
        HttpClient.mapRequest(HttpClientRequest.prependUrl(HIGHER_LOWER_IMAGE_URL)),
      );

      const drawings = yield* Semaphore.make(PARALLEL_DRAWINGS);
      const downloads = yield* Cache.make({
        capacity: 200,
        timeToLive: "1 hour",
        lookup: (name: string) =>
          client.get(`/${name}.png`).pipe(
            Effect.flatMap((response) => response.arrayBuffer),
            Effect.timeout("10 seconds"),
            Effect.mapError(failed),
          ),
      });
      const photo = (name: string) =>
        Cache.get(downloads, name).pipe(
          Effect.flatMap((data) => Effect.tryPromise({ try: () => loadImage(data), catch: failed })),
        );
      const photoOrFallback = (name: string) => photo(name).pipe(Effect.catch(() => photo(FALLBACK_IMAGE)));

      return HigherLowerImages.of({
        render: Effect.fn("HigherLowerImages.render")(
          function* (picture) {
            const [previous, current] = yield* Effect.all(
              [photoOrFallback(picture.previous.id), photoOrFallback(picture.current.id)],
              { concurrency: 2 },
            );
            return yield* Effect.tryPromise({
              try: () => drawRound({ previous, current }, picture).encode("jpeg", PICTURE_QUALITY),
              catch: failed,
            });
          },
          (effect) => drawings.withPermits(1)(effect),
        ),
      });
    }),
  );
}
