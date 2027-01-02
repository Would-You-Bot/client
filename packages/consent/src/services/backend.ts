import { c15tInstance, createMigrator, type DatabaseConfig } from "@c15t/backend";
import { CONSENT_BASE_PATH, CONSENT_SCHEMA, POLICY_RULES, TRUSTED_ORIGINS } from "../constants/consent.ts";
import { createWriteLimit } from "../utils/write-limit.ts";

const consentDatabase = (url: string): DatabaseConfig => ({
  dialect: "postgres",
  url,
  schema: CONSENT_SCHEMA,
});

export const migrateConsent = async (databaseUrl: string) => {
  const migrator = createMigrator(consentDatabase(databaseUrl));
  try {
    const report = await migrator.apply();
    if (report.blocked !== undefined) throw new Error(String(report.blocked));
  } finally {
    await migrator.dispose();
  }
};

export const createConsentBackend = (databaseUrl: string) => {
  const limit = createWriteLimit();
  const instance = c15tInstance({
    database: consentDatabase(databaseUrl),
    basePath: CONSENT_BASE_PATH,
    trustedOrigins: TRUSTED_ORIGINS,
    manifest: { appName: "Would You", policyRules: POLICY_RULES },
    ipAddress: { tracking: false },
    script: { enabled: false },
    openapi: { enabled: false },
  });
  return {
    handler: async (request: Request): Promise<Response> => limit(request) ?? instance.handler(request),
    dispose: () => instance.dispose(),
  };
};
