import { Context, Effect, Layer } from "effect";
import { AppConfig } from "../config/app-config.ts";

interface SignedBody {
  readonly signature: string | null;
  readonly timestamp: string | null;
  readonly body: string;
}

const decodeHex = (value: string): Uint8Array<ArrayBuffer> | null =>
  /^(?:[0-9a-f]{2})+$/i.test(value) ? Uint8Array.from(Buffer.from(value, "hex")) : null;

export class InteractionVerifier extends Context.Service<
  InteractionVerifier,
  {
    readonly verify: (request: SignedBody) => Effect.Effect<boolean>;
  }
>()("@would-you/interactions/services/InteractionVerifier") {
  static readonly layer = Layer.effect(
    InteractionVerifier,
    Effect.gen(function* () {
      const { publicKey } = yield* AppConfig;
      const keyBytes = decodeHex(publicKey);
      if (keyBytes === null) return yield* Effect.die(new Error("DISCORD_PUBLIC_KEY is not a hex string"));
      const key = yield* Effect.promise(() =>
        crypto.subtle.importKey("raw", keyBytes, { name: "Ed25519" }, false, ["verify"]),
      );

      return InteractionVerifier.of({
        verify: ({ body, signature, timestamp }) => {
          const bytes = signature === null ? null : decodeHex(signature);
          return bytes === null || timestamp === null
            ? Effect.succeed(false)
            : Effect.promise(() =>
                crypto.subtle.verify("Ed25519", key, bytes, new TextEncoder().encode(timestamp + body)),
              );
        },
      });
    }),
  );
}
