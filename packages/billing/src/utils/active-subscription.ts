import type Stripe from "stripe";
import { PAID_STATUSES, PAYMENT_RETRY_MS, RENEWAL_GRACE_MS } from "../constants/subscriptions.ts";
import type { ActiveSubscription } from "../types/subscription.ts";

const expiryOf = ({ cancel_at, cancel_at_period_end, items, status }: Stripe.Subscription): number | null => {
  if (items.data.length === 0) return null;
  if (status === "past_due") {
    return Math.max(...items.data.map((item) => item.current_period_start)) * 1000 + PAYMENT_RETRY_MS;
  }
  if (!PAID_STATUSES.has(status)) return null;
  const end = Math.max(...items.data.map((item) => item.current_period_end)) * 1000;
  const renews = !cancel_at_period_end && cancel_at === null;
  return renews ? end + RENEWAL_GRACE_MS : end;
};

export const activeSubscription = (
  subscription: Stripe.Subscription,
  now: number,
): ActiveSubscription | null => {
  const expiresAt = expiryOf(subscription);
  if (expiresAt === null || expiresAt <= now) return null;
  return {
    id: subscription.id,
    expiresAt: new Date(expiresAt),
    userId: subscription.metadata.userId ?? null,
  };
};

export const latestSubscription = (
  subscriptions: ReadonlyArray<Stripe.Subscription>,
  now: number,
): ActiveSubscription | null =>
  subscriptions
    .map((subscription) => activeSubscription(subscription, now))
    .filter((subscription) => subscription !== null)
    .toSorted((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime())[0] ?? null;
