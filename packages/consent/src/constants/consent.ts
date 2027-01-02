import { policyRulePresets } from "@c15t/backend";

export const CONSENT_BASE_PATH = "/api/c15t";
export const CONSENT_SCHEMA = "c15t";
export const TRUSTED_ORIGINS = ["wouldyoubot.gg", "localhost"];

export const POLICY_RULES = [
  policyRulePresets.europeOptIn(),
  policyRulePresets.quebecOptIn(),
  policyRulePresets.usPrivacyStatesOptOut(),
  policyRulePresets.worldOptOutNoPrompt(),
];

export const MAX_BODY_BYTES = 32_768;
export const WRITES_PER_WINDOW = 30;
export const WINDOW_MS = 60_000;
