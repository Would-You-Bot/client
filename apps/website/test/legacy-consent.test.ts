import { expect, it } from "vitest";
import { legacyRefusalCookie } from "@/utils/legacy-consent";

const refused = 'cookiePreferences={"necessary":true,"analytics":false}';

it("carries an old refusal over", () => {
  expect(legacyRefusalCookie(`theme=dark; ${refused}`, 0)).toContain("c15t=");
});

it("never carries an old permission over", () => {
  expect(legacyRefusalCookie('cookiePreferences={"necessary":true,"analytics":true}', 0)).toBeNull();
  expect(legacyRefusalCookie("", 0)).toBeNull();
});

it("keeps a newer choice", () => {
  expect(legacyRefusalCookie(`${refused}; c15t=abc`, 0)).toBeNull();
});
