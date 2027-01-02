import "server-only";
import { Redis } from "@upstash/redis";
import { SESSION_SECONDS } from "@/constants/auth";
import { requireEnv } from "@/lib/env";
import type { DiscordServer } from "@/types/discord";

const connect = () => new Redis({ url: requireEnv("REDIS_URL"), token: requireEnv("REDIS_TOKEN") });

const keyOf = (userId: string) => `servers:${userId}`;

export const saveServers = async (userId: string, servers: ReadonlyArray<DiscordServer>): Promise<void> => {
  await connect().set(keyOf(userId), servers, { ex: SESSION_SECONDS });
};

export const findServers = async (userId: string): Promise<ReadonlyArray<DiscordServer>> =>
  (await connect().get<ReadonlyArray<DiscordServer>>(keyOf(userId))) ?? [];
