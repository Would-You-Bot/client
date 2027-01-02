import { MAX_BODY_BYTES, WINDOW_MS, WRITES_PER_WINDOW } from "../constants/consent.ts";

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const createWriteLimit = (now: () => number = Date.now) => {
  const writes = new Map<string, number>();
  let windowStart = now();

  return (request: Request): Response | null => {
    if (READ_METHODS.has(request.method)) return null;
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
      return new Response(null, { status: 413 });
    }
    if (now() - windowStart >= WINDOW_MS) {
      writes.clear();
      windowStart = now();
    }
    const visitor = request.headers.get("cf-connecting-ip") ?? "unknown";
    const count = (writes.get(visitor) ?? 0) + 1;
    writes.set(visitor, count);
    return count > WRITES_PER_WINDOW ? new Response(null, { status: 429 }) : null;
  };
};
