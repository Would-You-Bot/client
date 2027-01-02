"use client";

import { ConsentRoot } from "c15t/next";
import type { ReactNode } from "react";
import { readCookies, writeCookie } from "@/lib/cookieUtils";
import { legacyRefusalCookie } from "@/utils/legacy-consent";
import { CookieBanner } from "./CookieBanner";
import { CookieDialog } from "./CookieDialog";

if (typeof document !== "undefined") {
  const refusal = legacyRefusalCookie(readCookies(), Date.now());
  if (refusal) writeCookie(refusal);
}

export const ConsentManager = ({ children }: { children: ReactNode }) => (
  <ConsentRoot>
    {children}
    <CookieBanner />
    <CookieDialog />
  </ConsentRoot>
);
