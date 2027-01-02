"use client";

import { useHeadlessConsentUI } from "c15t/next/headless";
import { Button } from "@/components/ui/button";

export const CookieBanner = () => {
  const { banner, openDialog, performAction } = useHeadlessConsentUI();

  if (!banner.isVisible) return null;

  return (
    <section
      aria-label="Cookies"
      className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-4 rounded-2xl border bg-popover p-5 text-popover-foreground shadow-xl sm:left-auto sm:w-96"
    >
      <p className="text-sm text-muted-foreground">
        We use cookies to enhance your browsing experience and analyze our traffic.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => performAction("accept")}>Accept All</Button>
        <Button variant="outline" onClick={() => performAction("reject")}>
          Required Only
        </Button>
        <Button variant="ghost" onClick={openDialog}>
          Customize
        </Button>
      </div>
    </section>
  );
};
