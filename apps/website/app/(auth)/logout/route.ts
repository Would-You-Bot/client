import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { COOKIES } from "@/constants/auth";
import { discordOAuthClient } from "@/helpers/oauth";
import { getAuthTokenOrNull } from "@/helpers/oauth/helpers";
import { safeRedirect } from "@/utils/safe-redirect";

export async function GET(request: NextRequest) {
  const session = await getAuthTokenOrNull();
  if (session !== null) {
    const { access_token, refresh_token } = session.payload.discord;
    await Promise.allSettled([
      discordOAuthClient.revokeToken(access_token, "access_token"),
      discordOAuthClient.revokeToken(refresh_token, "refresh_token"),
    ]);
  }

  const jar = await cookies();
  jar.delete(COOKIES.accessToken);
  jar.delete(COOKIES.idToken);
  redirect(safeRedirect(request.nextUrl.searchParams.get("redirect")));
}
