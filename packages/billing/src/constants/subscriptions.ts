import type Stripe from "stripe";

export const DAY_MS = 86_400_000;

export const RENEWAL_GRACE_MS = 3 * DAY_MS;

export const PAYMENT_RETRY_MS = 15 * DAY_MS;

export const PAID_STATUSES: ReadonlySet<Stripe.Subscription.Status> = new Set(["active", "trialing"]);

export const ENDED_STATUSES: ReadonlySet<Stripe.Subscription.Status> = new Set([
  "canceled",
  "unpaid",
  "incomplete_expired",
]);
