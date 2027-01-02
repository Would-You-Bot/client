import { databuddy } from "@c15t/integrations/databuddy";
import { defineConsentConfig, hosted } from "c15t/next";
import { CONSENT_BACKEND_URL, CONSENT_CATEGORIES, DATABUDDY_CLIENT_ID } from "@/constants/consent";

export default defineConsentConfig({
  backendURL: CONSENT_BACKEND_URL,
  mode: hosted(),
  options: { consentCategories: CONSENT_CATEGORIES },
  scripts: [databuddy({ clientId: DATABUDDY_CLIENT_ID, features: { webVitals: true } })],
});
