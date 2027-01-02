import {
  ID_HEADER,
  type InvalidSecret,
  SIGNATURE_HEADER,
  Signer,
  TIMESTAMP_HEADER,
  type WebhookEvent,
} from "@webhook-sdk/core";
import { Clock, DateTime, Effect, type Redacted, Schema } from "effect";

export interface SignedRequest {
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
}

export const signEvent = Effect.fnUntraced(function* <
  Type extends string,
  Data extends Schema.ConstraintCodec<unknown, unknown>,
>(
  event: WebhookEvent<Type, Data>,
  id: string,
  data: Data["Type"],
  secret: Redacted.Redacted<string>,
): Effect.fn.Return<SignedRequest, InvalidSecret | Schema.SchemaError, Signer> {
  const signer = yield* Signer;
  const now = yield* Clock.currentTimeMillis;
  const timestamp = Math.floor(now / 1000);
  const encoded = yield* Schema.encodeEffect(Schema.toCodecJson(event.data))(data);
  const body = JSON.stringify({
    type: event.type,
    timestamp: DateTime.formatIso(DateTime.makeUnsafe(now)),
    data: encoded,
  });
  const signature = yield* signer.sign({ secrets: [secret], id, timestamp, body });
  return {
    headers: {
      "content-type": "application/json",
      [ID_HEADER]: id,
      [TIMESTAMP_HEADER]: String(timestamp),
      [SIGNATURE_HEADER]: signature,
    },
    body,
  } satisfies SignedRequest;
});
