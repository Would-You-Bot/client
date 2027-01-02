export const DISCORD_API = "https://discord.com/api";
export const DISCORD_AUTHORIZE_URL = "https://discord.com/oauth2/authorize";
export const DISCORD_TOKEN_URL = `${DISCORD_API}/oauth2/token`;
export const DISCORD_REVOKE_URL = `${DISCORD_TOKEN_URL}/revoke`;
export const OAUTH_SCOPES = ["identify", "guilds"];

export const COOKIES = {
  accessToken: "OAUTH_TOKEN",
  idToken: "ID_TOKEN",
  redirect: "OAUTH_REDIRECT",
  state: "OAUTH_STATE",
} as const;

export const SESSION_SECONDS = 24 * 60 * 60;
