import "server-only";
import { createConsentBackend } from "@would-you/consent";
import { requireEnv } from "./env";

const shared = globalThis as typeof globalThis & {
  consentBackend?: ReturnType<typeof createConsentBackend>;
};

export const consentBackend = () => {
  shared.consentBackend ??= createConsentBackend(requireEnv("DATABASE_URL"));
  return shared.consentBackend;
};
