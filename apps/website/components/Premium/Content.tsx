"use client";

import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { ApplePay, GooglePay, Link, MasterCard, PayPal, Stripe, Visa } from "@/app/premium/_components/icons";
import DiscordLoginButton from "@/components/DiscordLoginButton";
import { DitherPanel } from "@/components/DitherPanel";
import { PageHeading } from "@/components/Page";
import { PREMIUM_FEATURES, PREMIUM_PRICE } from "@/constants/premium";
import { useIdToken } from "@/helpers/hooks";
import { Crown } from "@/icons/Crown";
import { BillingToggle } from "./BillingToggle";
import { CheckoutDialog } from "./CheckoutDialog";
import { PlanComparison } from "./PlanComparison";

const PRICE_SUMMARY = `**${PREMIUM_PRICE.monthly}** / month or **${PREMIUM_PRICE.yearly}** / year (2 months free)`;

export default function Content() {
  const [isMonthly, setIsMonthly] = useState(true);
  const idToken = useIdToken(null);

  return (
    <div className="flex flex-col gap-24">
      <div className="flex flex-col items-center gap-10">
        <div className="flex flex-col items-center gap-8">
          <PageHeading
            className="text-center"
            description="Select the plan that suits your needs and benefit from our Discord bot."
          >
            Premium
          </PageHeading>
          <BillingToggle isMonthly={isMonthly} onChange={setIsMonthly} />
        </div>
        <div className="flex w-full max-w-lg flex-col gap-6">
          <DitherPanel tone="split" className="p-3 sm:p-6">
            <div className="rounded-2xl border bg-background p-6 sm:p-8">
              <div className="flex h-8 items-center justify-between gap-4">
                <h2 className="flex items-center gap-2 text-2xl">
                  Premium
                  <Crown className="size-5" />
                </h2>
                {!isMonthly && (
                  <span className="rounded-full border px-3 py-1 text-sm font-medium" data-ai-ignore>
                    2 months free
                  </span>
                )}
              </div>
              <div className="mt-6 flex items-baseline gap-2" data-ai-content={PRICE_SUMMARY}>
                <span className="font-display text-5xl font-medium tracking-[-0.02em]">
                  {isMonthly ? PREMIUM_PRICE.monthly : PREMIUM_PRICE.yearly}
                </span>
                <span className="text-muted-foreground">{isMonthly ? "/ month" : "/ year"}</span>
              </div>
              <p className="mt-3 text-muted-foreground">Experience the full power of our Would You bot.</p>
              <ul className="my-8 flex flex-col gap-3.5 border-t pt-8">
                {PREMIUM_FEATURES.map((feature) => (
                  <li className="flex items-center gap-3" key={feature}>
                    <CheckIcon className="size-4.5 shrink-0 text-link" />
                    {feature}
                  </li>
                ))}
              </ul>
              {idToken ? (
                <>
                  <CheckoutDialog isMonthly={isMonthly} />
                  <p className="mt-4 text-center text-sm">
                    <a
                      href="/api/subs/manage"
                      className="font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
                    >
                      Manage your subscriptions
                    </a>
                  </p>
                </>
              ) : (
                <DiscordLoginButton className="h-11 w-full" redirect="/premium" />
              )}
            </div>
          </DitherPanel>
          <a
            href="https://stripe.com/"
            target="_blank"
            className="flex flex-wrap justify-center gap-2"
            rel="noopener"
            aria-label="Stripe"
            data-ai-ignore
          >
            <Stripe />
            <ApplePay />
            <GooglePay />
            <MasterCard />
            <Visa />
            <PayPal />
            <Link />
          </a>
        </div>
      </div>
      <PlanComparison />
    </div>
  );
}
