export const canonicalTimezone = (value: string): string | null => {
  const given = value.trim();
  try {
    const { timeZone } = new Intl.DateTimeFormat("en-US", { timeZone: given }).resolvedOptions();
    return timeZone.toLowerCase() === given.toLowerCase() ? timeZone : given;
  } catch {
    return null;
  }
};
