import { StripeClient, Subscriptions } from "@would-you/billing";
import { Guilds } from "@would-you/database";
import { isPremium } from "@would-you/domain";
import { Effect } from "effect";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthTokenOrNull } from "@/helpers/oauth/helpers";
import type { IdTokenData } from "@/helpers/oauth/types";
import { customerOf } from "@/lib/customer";
import { requireEnv, websiteUrl } from "@/lib/env";
import { problem } from "@/lib/respond";
import { runtime } from "@/lib/runtime";

const Checkout = z.object({
  serverId: z.string().regex(/^\d{17,20}$/),
  plan: z.enum(["monthly", "yearly"]),
});

type Plan = z.infer<typeof Checkout>["plan"];

const priceOf = (plan: Plan): string =>
  requireEnv(plan === "monthly" ? "PREMIUM_MONTHLY_PRICE_ID" : "PREMIUM_YEARLY_PRICE_ID");

const hasPremium = Effect.fn("checkout.hasPremium")(function* (serverId: string) {
  if (isPremium(yield* (yield* Guilds).find(serverId), Date.now())) return true;
  return (yield* (yield* Subscriptions).findActive(serverId)) !== null;
});

const createCheckout = Effect.fn("checkout.create")(function* (
  { plan, serverId }: z.infer<typeof Checkout>,
  user: Pick<IdTokenData, "id" | "username">,
) {
  const { call } = yield* StripeClient;
  const customer = yield* customerOf(user);
  const price = priceOf(plan);
  const session = yield* call("checkout.sessions.create", (stripe) =>
    stripe.checkout.sessions.create({
      mode: "subscription",
      customer,
      line_items: [{ price, quantity: 1 }],
      subscription_data: {
        metadata: { priceId: price, userId: user.id, serverId, monthly: String(plan === "monthly") },
      },
      allow_promotion_codes: true,
      allowed_payment_method_types: ["card", "paypal", "link"],
      success_url: websiteUrl(`/premium/success?type=${plan}&server=${serverId}`),
      cancel_url: websiteUrl("/premium"),
    }),
  );
  return session.url;
});

export async function POST(request: Request) {
  const session = await getAuthTokenOrNull();
  if (session === null) return problem(401, "You must be logged in to subscribe");

  const checkout = Checkout.safeParse(await request.json().catch(() => null));
  if (!checkout.success) return problem(422, "Select a server to continue");

  try {
    if (await runtime.runPromise(hasPremium(checkout.data.serverId))) {
      return problem(409, "This server already has an active premium subscription", { action: true });
    }
    return NextResponse.json({
      url: await runtime.runPromise(createCheckout(checkout.data, session.payload)),
    });
  } catch (error) {
    console.error("The checkout could not be created", error);
    return problem(500, "The checkout could not be started. Please try again later.");
  }
}
