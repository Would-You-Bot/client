import { StripeClient } from "@would-you/billing";
import { Effect } from "effect";
import { redirect } from "next/navigation";
import { getAuthTokenOrNull } from "@/helpers/oauth/helpers";
import { websiteUrl } from "@/lib/env";
import { problem } from "@/lib/respond";
import { runtime } from "@/lib/runtime";

const openPortal = Effect.fn("openPortal")(function* (customer: string) {
  const { call } = yield* StripeClient;
  const session = yield* call("billingPortal.sessions.create", (stripe) =>
    stripe.billingPortal.sessions.create({ customer, return_url: websiteUrl("/premium") }),
  );
  return session.url;
});

export async function GET() {
  const session = await getAuthTokenOrNull();
  if (session === null) return problem(401, "You must be logged in to manage your subscriptions");

  const url = await runtime.runPromise(openPortal(session.payload.customerId)).catch((error: unknown) => {
    console.error("The billing portal could not be opened", error);
    return null;
  });
  if (url === null) return problem(500, "The billing portal could not be opened. Please try again later.");
  redirect(url);
}
