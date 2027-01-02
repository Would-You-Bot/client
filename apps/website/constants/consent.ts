import type { AllConsentNames } from "c15t";

export const CONSENT_BACKEND_URL = "/api/c15t";
export const DATABUDDY_CLIENT_ID = "-uK7L4DEoLiXWIsEa0oxb";
export const LEGACY_COOKIE = "cookiePreferences";
export const CONSENT_COOKIE = "c15t";
export const CONSENT_MAX_AGE_SECONDS = 31_536_000;

export const CONSENT_CATEGORIES = ["necessary", "measurement"] satisfies AllConsentNames[];

export const CONSENT_LABELS: Partial<Record<AllConsentNames, { title: string; description: string }>> = {
  necessary: {
    title: "Necessary",
    description: "All the necessary cookies needed to run the website.",
  },
  measurement: {
    title: "Analytics",
    description: "Optional analytics used to enhance your analytics.",
  },
};
