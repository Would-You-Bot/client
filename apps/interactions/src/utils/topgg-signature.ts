import { createHmac, timingSafeEqual } from "node:crypto";
import { Redacted } from "effect";
import { SIGNATURE_TOLERANCE_SECONDS } from "../constants/votes.ts";

interface SignedBody {
  readonly header: string;
  readonly body: string;
  readonly secret: Redacted.Redacted<string>;
  readonly now: number;
}

export const isSignedByTopgg = ({ body, header, now, secret }: SignedBody): boolean => {
  const match = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(header);
  if (match?.[1] === undefined || match[2] === undefined) return false;
  if (Math.abs(now / 1000 - Number(match[1])) > SIGNATURE_TOLERANCE_SECONDS) return false;
  const expected = createHmac("sha256", Redacted.value(secret)).update(`${match[1]}.${body}`).digest();
  return timingSafeEqual(expected, Buffer.from(match[2], "hex"));
};
