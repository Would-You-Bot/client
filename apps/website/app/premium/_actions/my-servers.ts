"use server";

import { getAuthTokenOrNull } from "@/helpers/oauth/helpers";
import { findServers } from "@/lib/server-list";
import type { DiscordServer } from "@/types/discord";

export async function myServers(): Promise<ReadonlyArray<DiscordServer>> {
  const session = await getAuthTokenOrNull();
  return session === null ? [] : findServers(session.payload.id);
}
