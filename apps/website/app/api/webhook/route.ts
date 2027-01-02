import { StripeClient, Subscriptions, subscriptionOfEvent } from "@would-you/billing";
import { Effect } from "effect";
import { NextResponse } from "next/server";
import { requireEnv } from "@/lib/env";
import { problem } from "@/lib/respond";
import { runtime } from "@/lib/runtime";

const receive = Effect.fn("stripeWebhook")(function* (payload: string, signature: string, secret: string) {
  const { call } = yield* StripeClient;
  return yield* call("webhooks.constructEvent", (stripe) =>
    stripe.webhooks.constructEventAsync(payload, signature, secret),
  );
});

const sync = Effect.fn("stripeWebhook.sync")(function* (subscriptionId: string) {
  yield* (yield* Subscriptions).sync(subscriptionId);
});

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature") ?? "";
  const secret = requireEnv("STRIPE_WEBHOOK_SECRET");
  const event = await runtime.runPromise(receive(await request.text(), signature, secret)).catch(() => null);
  if (event === null) return problem(400, "The signature is not valid");

  const subscriptionId = subscriptionOfEvent(event);
  if (subscriptionId === null) return NextResponse.json({ status: "ignored" });

  try {
    await runtime.runPromise(sync(subscriptionId));
    return NextResponse.json({ status: "success" });
  } catch (error) {
    console.error(`The subscription ${subscriptionId} could not be saved`, error);
    return problem(500, "The subscription could not be saved");
  }
}
