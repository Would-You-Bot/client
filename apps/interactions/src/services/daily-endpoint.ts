import { TenantId, Webhooks } from "@webhook-sdk/core";
import { Database } from "@would-you/database";
import { DailyMessageDue } from "@would-you/events";
import { sql } from "drizzle-orm";
import { Context, Effect, Layer, type Redacted } from "effect";
import { AppConfig } from "../config/app-config.ts";
import { DAILY_ENDPOINT_PATH, DAILY_TENANT } from "../constants/daily.ts";

const STARTUP_LOCK = 7_301_942;

export class DailyEndpoint extends Context.Service<
  DailyEndpoint,
  {
    readonly secret: Redacted.Redacted<string>;
  }
>()("@would-you/interactions/services/DailyEndpoint") {
  static readonly layer = Layer.effect(
    DailyEndpoint,
    Effect.gen(function* () {
      const { port } = yield* AppConfig;
      const webhooks = yield* Webhooks;
      const db = yield* Database;
      const tenantId = TenantId.make(DAILY_TENANT);
      const url = `http://127.0.0.1:${port}${DAILY_ENDPOINT_PATH}`;

      const findOrCreate = Effect.gen(function* () {
        yield* db.execute(sql`SELECT pg_advisory_xact_lock(${STARTUP_LOCK})`);
        const [existing] = yield* webhooks.listEndpoints(tenantId);
        if (existing === undefined) {
          return (yield* webhooks.createEndpoint({ tenantId, url, events: [DailyMessageDue.type] })).secret;
        }
        if (existing.url !== url || existing.disabledReason !== null) {
          yield* webhooks.updateEndpoint({ tenantId, endpointId: existing.id, url, disabled: false });
        }
        return yield* webhooks.getSecret({ tenantId, endpointId: existing.id });
      });

      return DailyEndpoint.of({ secret: yield* db.transaction(() => findOrCreate) });
    }),
  );
}
