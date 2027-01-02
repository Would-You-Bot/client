import { StripeClient } from "@would-you/billing";
import { Effect } from "effect";
import { redirect } from "next/navigation";
import { MANAGE_PATH, PREMIUM_PATH } from "@/constants/site";
import { getAuthTokenOrNull } from "@/helpers/oauth/helpers";
import { findCustomer } from "@/lib/customer";
import { websiteUrl } from "@/lib/env";
import { problem } from "@/lib/respond";
import { runtime } from "@/lib/runtime";

const openPortal = Effect.fn("openPortal")(function* (userId: string) {
  const customer = yield* findCustomer(userId);
  if (customer === null) return PREMIUM_PATH;
  const { call } = yield* StripeClient;
  const session = yield* call("billingPortal.sessions.create", (stripe) =>
    stripe.billingPortal.sessions.create({ customer, return_url: websiteUrl(PREMIUM_PATH) }),
  );
  return session.url;
});

export async function GET() {
  const session = await getAuthTokenOrNull();
  if (session === null) redirect(`/login?redirect=${encodeURIComponent(MANAGE_PATH)}`);

  const url = await runtime.runPromise(openPortal(session.payload.id)).catch((error: unknown) => {
    console.error("The billing portal could not be opened", error);
    return null;
  });
  if (url === null) return problem(500, "The billing portal could not be opened. Please try again later.");
  redirect(url);
}
