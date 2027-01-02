import type { APIButtonComponent } from "discord-api-types/v10";
import { Effect, Random } from "effect";
import { EMOJIS } from "../constants/emojis.ts";
import { INVITE_URL, PREMIUM_URL } from "../constants/links.ts";
import { linkButton } from "../utils/components.ts";

export const promoButton = (premium: boolean): Effect.Effect<ReadonlyArray<APIButtonComponent>> =>
  Random.nextIntBetween(0, 15).pipe(
    Effect.map((roll) =>
      premium || roll > 4
        ? []
        : roll < 3
          ? [linkButton("Invite", INVITE_URL, EMOJIS.logo)]
          : [linkButton("Premium", PREMIUM_URL, EMOJIS.premium)],
    ),
  );
