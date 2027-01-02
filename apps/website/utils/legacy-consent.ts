import { CONSENT_COOKIE, CONSENT_MAX_AGE_SECONDS, LEGACY_COOKIE } from "@/constants/consent";

const cookieValue = (cookies: string, name: string) =>
  cookies
    .split(/;\s*/)
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.slice(name.length + 1);

export const legacyRefusalCookie = (cookies: string, now: number): string | null => {
  if (cookieValue(cookies, CONSENT_COOKIE)) return null;
  if (!cookieValue(cookies, LEGACY_COOKIE)?.includes('"analytics":false')) return null;
  const record = {
    consents: { necessary: true, measurement: false },
    consentInfo: { time: now, type: "necessary" },
  };
  return `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(record))}; Path=/; Max-Age=${CONSENT_MAX_AGE_SECONDS}; Secure; SameSite=Lax`;
};
