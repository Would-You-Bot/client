import { createServer, type IncomingMessage } from "node:http";
import { Context, Effect, Layer } from "effect";

export interface DiscordRequest {
  readonly method: string;
  readonly path: string;
  readonly body: Record<string, unknown>;
}

const CHANNEL_ID = "300000000000000001";

const readBody = async (request: IncomingMessage) => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  return text.startsWith("{") ? JSON.parse(text) : { raw: text };
};

export const DISCORD_PREMIUM_SERVER_ID = "210000000000000012";

const answer = (method: string, path: string): unknown => {
  if (method === "GET" && /\/channels\/\d+\/messages\/\d+$/.test(path))
    return {
      id: path.split("/").at(-1),
      reactions: [
        { count: 4, me: true, emoji: { id: null, name: "✅" } },
        { count: 2, me: true, emoji: { id: null, name: "❌" } },
        { count: 5, me: false, emoji: { id: null, name: "🔥" } },
      ],
    };
  if (path.endsWith("/emojis")) return { items: [] };
  if (path.endsWith("/commands")) return [];
  if (path.endsWith("/entitlements"))
    return [{ id: "700000000000000001", guild_id: DISCORD_PREMIUM_SERVER_ID, ends_at: null, deleted: false }];
  if (/\/users\/\d+$/.test(path)) return { id: path.split("/").at(-1), username: "voter", avatar: null };
  if (method === "POST" && /\/channels\/\d+\/webhooks$/.test(path))
    return { id: "400000000000000001", token: "token" };
  return { id: "500000000000000001", channel_id: CHANNEL_ID };
};

export class FakeDiscord extends Context.Service<
  FakeDiscord,
  {
    readonly url: string;
    readonly requests: Array<DiscordRequest>;
    readonly failures: Map<RegExp, { readonly status: number; readonly code?: number }>;
    readonly messages: Map<string, object>;
  }
>()("@would-you/interactions/test/FakeDiscord") {
  static readonly layer = Layer.effect(
    FakeDiscord,
    Effect.gen(function* () {
      const requests: Array<DiscordRequest> = [];
      const failures = new Map<RegExp, { status: number; code?: number }>();
      const messages = new Map<string, object>();
      const server = createServer(async (request, response) => {
        const method = request.method ?? "GET";
        const path = (request.url ?? "").replace(/\?.*$/, "").replace("%40", "@");
        requests.push({ method, path, body: await readBody(request) });
        const failure = [...failures].find(([pattern]) => pattern.test(`${method} ${path}`))?.[1];
        response.writeHead(failure?.status ?? 200, { "content-type": "application/json" });
        response.end(
          JSON.stringify(
            failure === undefined
              ? (messages.get(`${method} ${path.split("/").slice(-2).join("/")}`) ?? answer(method, path))
              : { code: failure.code, message: "No" },
          ),
        );
      });
      yield* Effect.acquireRelease(
        Effect.promise(() => new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))),
        () =>
          Effect.promise(() => {
            server.closeAllConnections();
            return new Promise<void>((resolve) => server.close(() => resolve()));
          }),
      );
      const address = server.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      return FakeDiscord.of({ url: `http://127.0.0.1:${port}/api`, requests, messages, failures });
    }),
  );
}
