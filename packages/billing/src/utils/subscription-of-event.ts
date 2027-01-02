import type Stripe from "stripe";

const idOf = (reference: unknown): string | null => {
  if (typeof reference === "string") return reference;
  return typeof reference === "object" &&
    reference !== null &&
    "id" in reference &&
    typeof reference.id === "string"
    ? reference.id
    : null;
};

export const subscriptionOfEvent = (event: Stripe.Event): string | null => {
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return event.data.object.id;
    case "invoice.paid":
    case "invoice.payment_failed":
    case "invoice.payment_succeeded": {
      const invoice: Stripe.Invoice & { readonly subscription?: unknown } = event.data.object;
      return idOf(invoice.parent?.subscription_details?.subscription) ?? idOf(invoice.subscription);
    }
    default:
      return null;
  }
};
