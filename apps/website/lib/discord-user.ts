import "server-only";
import { z } from "zod";
import { DISCORD_API } from "@/constants/auth";

const Profile = z.object({
  id: z.string(),
  username: z.string(),
  avatar: z.string().nullable(),
  global_name: z.string().nullable(),
});

const Servers = z.array(z.object({ id: z.string(), name: z.string(), icon: z.string().nullable() }));

const read = async <Output>(
  path: string,
  accessToken: string,
  schema: z.ZodType<Output>,
): Promise<Output> => {
  const response = await fetch(`${DISCORD_API}${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) throw new Error(`Discord answered ${path} with status ${response.status}`);
  return schema.parse(await response.json());
};

export const discordUser = async (accessToken: string) => {
  const [profile, servers] = await Promise.all([
    read("/users/@me", accessToken, Profile),
    read("/users/@me/guilds", accessToken, Servers),
  ]);
  return { profile, servers };
};
