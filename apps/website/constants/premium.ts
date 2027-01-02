import type { PlanComparisonRow } from "@/types/premium";

export const PREMIUM_PRICE = { monthly: 2.99, yearly: 29.99 } as const;

export const PREMIUM_FEATURES = [
  "All Freemium Features",
  "Unlimited Custom Questions",
  "Customized Webhook Branding",
  "Prevent Questions from Repeating",
  "Get Rid of Button Ads",
  "Auto Pin Daily Messages",
  "Support the Development",
] as const;

export const PLAN_COMPARISON: ReadonlyArray<PlanComparisonRow> = [
  { criteria: "5 Gamemodes", free: true, premium: true },
  { criteria: "Question of the Day", free: true, premium: true },
  { criteria: "Question Repeat Prevention", free: false, premium: true },
  { criteria: "Thousands of Questions", free: true, premium: true },
  { criteria: "Custom Questions", free: "Limited (100 per category)", premium: "Unlimited" },
  { criteria: "Custom Webhook Branding", free: false, premium: true },
  { criteria: "Auto Pin Daily Messages", free: false, premium: true },
];
