import { createHash, timingSafeEqual } from "node:crypto";
import { Redacted } from "effect";

const digest = (value: string) => createHash("sha256").update(value).digest();

export const matchesSecret = (given: string | undefined, secret: Redacted.Redacted<string> | null): boolean =>
  given !== undefined && secret !== null && timingSafeEqual(digest(given), digest(Redacted.value(secret)));

export const hasBearer = (header: string | undefined, secret: Redacted.Redacted<string> | null): boolean =>
  matchesSecret(header?.replace(/^Bearer /i, ""), secret);
