import type { PremiumGrant } from "@would-you/database";
import type { APIEntitlement } from "discord-api-types/v10";
import { ONGOING_PREMIUM_MS } from "../constants/premium.ts";

type EntitlementTerms = Pick<APIEntitlement, "user_id" | "ends_at">;

export const entitlementGrant = ({ ends_at, user_id }: EntitlementTerms, now: number): PremiumGrant => ({
  userId: user_id ?? null,
  expiresAt: ends_at == null ? new Date(now + ONGOING_PREMIUM_MS) : new Date(ends_at),
});
