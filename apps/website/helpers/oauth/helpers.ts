import { cookies } from "next/headers";
import { parseJWT } from "oslo/jwt";
import { cache } from "react";
import { COOKIES } from "@/constants/auth";
import { verifyJwt } from "@/helpers/jwt";
import type { IdTokenJWT, OAuthTokenJWT } from "@/helpers/oauth/types";

export const getAuthTokenOrNull = cache(async (): Promise<OAuthTokenJWT | null> => {
  const token = (await cookies()).get(COOKIES.accessToken)?.value;
  if (!token) return null;
  return verifyJwt(token).then(
    (jwt) => jwt as OAuthTokenJWT,
    () => null,
  );
});

export const getIdToken = async (): Promise<IdTokenJWT | null> => {
  const token = (await cookies()).get(COOKIES.idToken)?.value;
  return token ? (parseJWT(token) as IdTokenJWT | null) : null;
};
