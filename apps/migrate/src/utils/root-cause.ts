import { Cause } from "effect";

const MAX_DEPTH = 10;
const MAX_LENGTH = 500;

interface ErrorDetails {
  readonly code?: unknown;
  readonly message?: unknown;
  readonly detail?: unknown;
}

const innerOf = (error: object): unknown =>
  Cause.isCause(error)
    ? Cause.squash(error)
    : ("cause" in error && error.cause) || ("reason" in error && error.reason) || null;

export const rootCause = (error: unknown): ErrorDetails => {
  let current = error;
  for (let depth = 0; depth < MAX_DEPTH; depth += 1) {
    if (typeof current !== "object" || current === null) break;
    const inner = innerOf(current);
    if (typeof inner !== "object" || inner === null) return current;
    current = inner;
  }
  return { message: String(current) };
};

export const describeError = (error: unknown): string => {
  const { code, detail, message } = rootCause(error);
  return [code, message, detail]
    .filter((part) => typeof part === "string" && part !== "")
    .join(" | ")
    .slice(0, MAX_LENGTH);
};
