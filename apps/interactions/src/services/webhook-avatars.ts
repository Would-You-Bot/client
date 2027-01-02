import { Context, Effect, Layer } from "effect";
import { AVATAR_TIMEOUT_MS } from "../constants/daily.ts";
import { ServiceError } from "../errors/service-error.ts";
import { imageDataUri } from "../utils/image-data.ts";

const download = async (url: string): Promise<string> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(AVATAR_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`The avatar answered with status ${response.status}`);
  const image = imageDataUri(new Uint8Array(await response.arrayBuffer()));
  if (image === null) throw new Error("The avatar is not an image");
  return image;
};

export class WebhookAvatars extends Context.Service<
  WebhookAvatars,
  {
    readonly load: (url: string) => Effect.Effect<string, ServiceError>;
  }
>()("@would-you/interactions/services/WebhookAvatars") {
  static readonly layer = Layer.succeed(
    WebhookAvatars,
    WebhookAvatars.of({
      load: (url) =>
        Effect.tryPromise({
          try: () => download(url),
          catch: (cause) => new ServiceError({ service: "avatars", cause }),
        }).pipe(Effect.withSpan("WebhookAvatars.load")),
    }),
  );
}
