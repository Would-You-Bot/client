import { OAuth2Client } from "oslo/oauth2";
import { DISCORD_AUTHORIZE_URL, DISCORD_REVOKE_URL, DISCORD_TOKEN_URL, OAUTH_SCOPES } from "@/constants/auth";
import { requireEnv, websiteUrl } from "@/lib/env";

const clientId = () => requireEnv("DISCORD_APPLICATION_ID");
const clientSecret = () => requireEnv("DISCORD_CLIENT_SECRET");

const createClient = () =>
  new OAuth2Client(clientId(), DISCORD_AUTHORIZE_URL, DISCORD_TOKEN_URL, {
    redirectURI: websiteUrl("/login"),
  });

export const discordOAuthClient = {
  createAuthorizationUrl: (state: string) =>
    createClient().createAuthorizationURL({ state, scopes: OAUTH_SCOPES }),
  validateAuthorizationCode: (code: string) =>
    createClient().validateAuthorizationCode<{
      refresh_token: string;
      expires_in: number;
      access_token: string;
      token_type: string;
      scope: string;
    }>(code, {
      credentials: clientSecret(),
      authenticateWith: "request_body",
    }),
  revokeToken: (token: string, tokenType: "access_token" | "refresh_token") =>
    fetch(DISCORD_REVOKE_URL, {
      method: "POST",
      body: new URLSearchParams({
        token,
        token_type_hint: tokenType,
        client_id: clientId(),
        client_secret: clientSecret(),
      }),
    }),
};
