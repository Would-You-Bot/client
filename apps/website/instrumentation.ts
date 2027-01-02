export const register = async () => {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  const { migrateConsent } = await import("@would-you/consent");
  await migrateConsent(process.env.DATABASE_URL).catch((error: unknown) =>
    console.error("The consent tables could not be created", error),
  );
};
