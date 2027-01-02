import type Stripe from "stripe";
import { PAID_STATUSES } from "../constants/subscriptions.ts";
import type { ActiveSubscription } from "../types/subscription.ts";

const isLive = ({ expiresAt }: ActiveSubscription, now: number): boolean => expiresAt.getTime() > now;

export const activeSubscription = (
  { id, items, metadata, status }: Stripe.Subscription,
  now: number,
): ActiveSubscription | null => {
  if (!PAID_STATUSES.has(status) || items.data.length === 0) return null;
  const end = Math.max(...items.data.map((item) => item.current_period_end));
  const subscription = { id, expiresAt: new Date(end * 1000), userId: metadata.userId ?? null };
  return isLive(subscription, now) ? subscription : null;
};

export const latestSubscription = (
  subscriptions: ReadonlyArray<Stripe.Subscription>,
  now: number,
): ActiveSubscription | null =>
  subscriptions
    .map((subscription) => activeSubscription(subscription, now))
    .filter((subscription) => subscription !== null)
    .toSorted((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime())[0] ?? null;
