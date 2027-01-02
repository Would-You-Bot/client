import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { generateState } from "oslo/oauth2";
import { COOKIES, OAUTH_SCOPES, SESSION_SECONDS } from "@/constants/auth";
import { signJwt } from "@/helpers/jwt";
import { discordOAuthClient } from "@/helpers/oauth";
import { customerOf } from "@/lib/customer";
import { discordUser } from "@/lib/discord-user";
import { runtime } from "@/lib/runtime";
import { saveServers } from "@/lib/server-list";
import { safeRedirect } from "@/utils/safe-redirect";

const privateCookie = {
  path: "/",
  secure: true,
  httpOnly: true,
  sameSite: "lax",
  maxAge: SESSION_SECONDS,
} as const;

const sameState = (expected: string | undefined, actual: string | null): boolean => {
  if (!expected || actual?.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
};

const startLogin = async (returnTo: string | null): Promise<string> => {
  const jar = await cookies();
  const state = generateState();
  jar.set(COOKIES.redirect, safeRedirect(returnTo), privateCookie);
  jar.set(COOKIES.state, state, privateCookie);
  return (await discordOAuthClient.createAuthorizationUrl(state)).href;
};

const finishLogin = async (code: string) => {
  const { access_token, expires_in, refresh_token, scope } =
    await discordOAuthClient.validateAuthorizationCode(code);
  const granted = scope.split(" ");
  const missing = OAUTH_SCOPES.filter((name) => !granted.includes(name));
  if (missing.length > 0) throw new Error(`The login is missing the scopes ${missing.join(", ")}`);

  const { profile, servers } = await discordUser(access_token);
  const [customerId] = await Promise.all([
    runtime.runPromise(customerOf(profile)),
    saveServers(profile.id, servers),
  ]);
  const user = { ...profile, customerId };
  const discord = { access_token, refresh_token, exp: Date.now() + expires_in * 1000 };
  return { accessToken: await signJwt({ ...user, discord }), idToken: await signJwt(user) };
};

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  if (code === null) {
    redirect(searchParams.has("error") ? "/" : await startLogin(searchParams.get("redirect")));
  }

  const jar = await cookies();
  const expected = jar.get(COOKIES.state)?.value;
  jar.delete(COOKIES.state);
  if (!sameState(expected, searchParams.get("state"))) redirect("/");

  const session = await finishLogin(code).catch((error: unknown) => {
    console.error("The login failed", error);
    return null;
  });
  if (session === null) redirect("/");

  jar.set(COOKIES.accessToken, session.accessToken, privateCookie);
  jar.set(COOKIES.idToken, session.idToken, {
    path: "/",
    secure: true,
    sameSite: "lax",
    maxAge: SESSION_SECONDS,
  });
  redirect(safeRedirect(jar.get(COOKIES.redirect)?.value));
}
