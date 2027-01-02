import { assert, layer } from "@effect/vitest";
import { Guilds } from "@would-you/database";
import { Effect } from "effect";
import { DiscordPremium } from "../src/services/discord-premium.ts";
import { DISCORD_PREMIUM_SERVER_ID } from "./support/fake-discord.ts";
import { PAYING_SERVER_ID, TestServices } from "./support/services.ts";

const DAY = 86_400_000;
const deleted = (guildId: string) =>
  ({ change: "deleted", entitlement: { id: "1", guild_id: guildId } }) as never;
const created = (guildId: string, endsAt: string | null) =>
  ({ change: "created", entitlement: { id: "1", guild_id: guildId, ends_at: endsAt } }) as never;

layer(TestServices, { timeout: "30 seconds", excludeTestServices: true })(
  "premium bought on Discord",
  (it) => {
    it.effect("stays on for as long as Discord lists the subscription", () =>
      Effect.gen(function* () {
        const guilds = yield* Guilds;
        yield* (yield* DiscordPremium).renew;
        const guild = yield* guilds.ensure(DISCORD_PREMIUM_SERVER_ID);
        assert.isTrue(guild.premium);
        const left = (guild.premiumExpiresAt?.getTime() ?? 0) - Date.now();
        assert.isTrue(left > 2 * DAY && left <= 3 * DAY);
      }),
    );

    it.effect("ends with the Discord subscription", () =>
      Effect.gen(function* () {
        const guilds = yield* Guilds;
        const { change } = yield* DiscordPremium;
        yield* change(created("210000000000000013", null));
        assert.isTrue((yield* guilds.ensure("210000000000000013")).premium);
        yield* change(deleted("210000000000000013"));
        assert.isFalse((yield* guilds.ensure("210000000000000013")).premium);
      }),
    );

    it.effect("leaves premium from Stripe and lifetime premium alone", () =>
      Effect.gen(function* () {
        const guilds = yield* Guilds;
        const { change } = yield* DiscordPremium;
        yield* change(created(PAYING_SERVER_ID, null));
        yield* change(deleted(PAYING_SERVER_ID));
        assert.isTrue((yield* guilds.ensure(PAYING_SERVER_ID)).premium);

        yield* guilds.grantPremium("210000000000000014", { expiresAt: null, userId: null });
        yield* change(deleted("210000000000000014"));
        assert.isTrue((yield* guilds.ensure("210000000000000014")).premium);
      }),
    );
  },
);
