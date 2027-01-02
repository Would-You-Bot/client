"use client";

import { useEffect, useState } from "react";
import { CookieDialog, useCookieContext } from "@/components/cookies";
import { Button } from "@/components/ui/button";
import { readCookies } from "@/lib/cookieUtils";

export function CookieBanner() {
  const { setShowBanner, state, setPreferences } = useCookieContext();
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const cookieString = readCookies();
    const isCookiesSet = cookieString.includes("cookiePreferences=");
    setShowBanner(!isCookiesSet);
  }, [setShowBanner]);

  const handleAcceptAll = () => {
    const allPreferences = {
      necessary: true,
      analytics: true,
    };
    setPreferences(allPreferences);
    setShowBanner(false);
  };

  const handleRequiredOnly = () => {
    const requiredPreferences = {
      necessary: true,
      analytics: false,
    };
    setPreferences(requiredPreferences);
    setShowBanner(false);
  };

  if (!state.preferences.necessary) return null;

  return (
    <>
      <div className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-4 rounded-2xl border bg-popover p-5 text-popover-foreground shadow-xl sm:left-auto sm:w-96">
        <p className="text-sm text-muted-foreground">
          We use cookies to enhance your browsing experience and analyze our traffic.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleAcceptAll}>Accept All</Button>
          <Button variant="outline" onClick={handleRequiredOnly}>
            Required Only
          </Button>
          <Button variant="ghost" onClick={() => setShowModal(true)}>
            Customize
          </Button>
        </div>
      </div>

      <CookieDialog
        open={showModal}
        preferences={state.preferences}
        onSave={setPreferences}
        onClose={() => setShowModal(false)}
      />
    </>
  );
}
