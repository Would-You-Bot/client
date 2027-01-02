import { type BillingError, Subscriptions } from "@would-you/billing";
import { type DatabaseError, Guilds } from "@would-you/database";
import type { EntitlementChanged } from "@would-you/events";
import type { APIEntitlement } from "discord-api-types/v10";
import { Clock, Context, Effect, Layer } from "effect";
import { AppConfig } from "../config/app-config.ts";
import { ENTITLEMENT_PAGE_SIZE } from "../constants/premium.ts";
import type { DiscordError } from "../errors/discord-error.ts";
import { entitlementGrant } from "../utils/entitlement-grant.ts";
import { Discord } from "./discord.ts";

export class DiscordPremium extends Context.Service<
  DiscordPremium,
  {
    readonly change: (
      event: typeof EntitlementChanged.data.Type,
    ) => Effect.Effect<void, BillingError | DatabaseError>;
    readonly renew: Effect.Effect<void>;
  }
>()("@would-you/interactions/services/DiscordPremium") {
  static readonly layer = Layer.effect(
    DiscordPremium,
    Effect.gen(function* () {
      const { applicationId } = yield* AppConfig;
      const { call } = yield* Discord;
      const guilds = yield* Guilds;
      const subscriptions = yield* Subscriptions;

      const ongoing = Effect.fn("DiscordPremium.ongoing")(function* (): Effect.fn.Return<
        ReadonlyArray<APIEntitlement>,
        DiscordError
      > {
        const found: APIEntitlement[] = [];
        let page: ReadonlyArray<APIEntitlement>;
        do {
          const before = found.at(-1)?.id;
          page = yield* call("entitlements", (api) =>
            api.monetization.getEntitlements(applicationId, {
              exclude_ended: true,
              limit: ENTITLEMENT_PAGE_SIZE,
              ...(before === undefined ? {} : { before }),
            }),
          );
          found.push(...page.toSorted((a, b) => (BigInt(a.id) > BigInt(b.id) ? -1 : 1)));
        } while (page.length === ENTITLEMENT_PAGE_SIZE);
        return found;
      });

      const change = Effect.fn("DiscordPremium.change")(function* ({
        change: kind,
        entitlement,
      }: typeof EntitlementChanged.data.Type) {
        const guildId = entitlement.guild_id;
        if (guildId === undefined) return;
        if (kind === "deleted") return yield* subscriptions.end(guildId, null);
        yield* guilds.grantPremium(guildId, entitlementGrant(entitlement, yield* Clock.currentTimeMillis));
      });

      const renew = Effect.gen(function* () {
        const now = yield* Clock.currentTimeMillis;
        yield* Effect.forEach(
          yield* ongoing(),
          (entitlement) =>
            entitlement.guild_id === undefined || entitlement.deleted
              ? Effect.void
              : guilds.grantPremium(entitlement.guild_id, entitlementGrant(entitlement, now)),
          { discard: true },
        );
      }).pipe(
        Effect.catch((error) => Effect.logError("Premium bought on Discord could not be renewed", error)),
        Effect.withSpan("DiscordPremium.renew"),
      );

      return DiscordPremium.of({ change, renew });
    }),
  );
}
