import { AwsClient } from "aws4fetch";
import type { APIAttachment } from "discord-api-types/v10";
import { Context, Effect, Layer, Redacted } from "effect";
import { AppConfig } from "../config/app-config.ts";
import { BUCKET_URL } from "../constants/links.ts";
import { ServiceError } from "../errors/service-error.ts";

const IMAGE_TYPES: ReadonlyArray<string> = ["image/png", "image/jpeg", "image/gif", "image/webp"];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const BUCKET = "would-you";

export type StoredAvatar = { readonly url: string } | "unsupported";

export class AvatarStorage extends Context.Service<
  AvatarStorage,
  {
    readonly store: (guildId: string, attachment: APIAttachment) => Effect.Effect<StoredAvatar, ServiceError>;
  }
>()("@would-you/interactions/services/AvatarStorage") {
  static readonly layer = Layer.effect(
    AvatarStorage,
    Effect.gen(function* () {
      const { r2 } = yield* AppConfig;
      const client =
        r2 === null
          ? null
          : {
              endpoint: `https://${r2.accountId}.r2.cloudflarestorage.com/${BUCKET}`,
              aws: new AwsClient({
                accessKeyId: Redacted.value(r2.accessKeyId),
                secretAccessKey: Redacted.value(r2.secretAccessKey),
                service: "s3",
                region: "auto",
              }),
            };

      const request = (run: () => Promise<Response>) =>
        Effect.tryPromise({
          try: async () => {
            const response = await run();
            if (!response.ok) throw new Error(`The storage answered with status ${response.status}`);
            return response.arrayBuffer();
          },
          catch: (cause) => new ServiceError({ service: "r2", cause }),
        });

      return AvatarStorage.of({
        store: Effect.fn("AvatarStorage.store")(function* (guildId: string, attachment: APIAttachment) {
          const type = attachment.content_type?.split(";")[0] ?? "";
          if (!IMAGE_TYPES.includes(type) || attachment.size > MAX_IMAGE_BYTES) return "unsupported";
          if (client === null) {
            return yield* new ServiceError({ service: "r2", cause: new Error("The R2 keys are not set") });
          }
          const key = `${guildId}-${crypto.randomUUID()}`;
          const image = yield* request(() => fetch(attachment.url));
          yield* request(() =>
            client.aws.fetch(`${client.endpoint}/${key}`, {
              method: "PUT",
              headers: { "content-type": type },
              body: image,
            }),
          );
          return { url: `${BUCKET_URL}/${key}` };
        }),
      });
    }),
  );
}
