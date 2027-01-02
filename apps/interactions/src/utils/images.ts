import type { APIUser } from "discord-api-types/v10";
import { DEFAULT_AVATAR_URL } from "../constants/links.ts";

const CDN = "https://cdn.discordapp.com";

const assetUrl = (path: string, hash: string, extension?: string) =>
  `${CDN}/${path}/${hash}.${extension ?? (hash.startsWith("a_") ? "gif" : "webp")}`;

export const avatarUrl = ({ avatar, id }: Pick<APIUser, "avatar" | "id">): string =>
  avatar === null ? DEFAULT_AVATAR_URL : assetUrl(`avatars/${id}`, avatar);

export const serverIconUrl = (
  { icon, id }: { readonly id: string; readonly icon: string | null },
  extension?: "png" | "webp",
): string | undefined => (icon === null ? undefined : assetUrl(`icons/${id}`, icon, extension));
