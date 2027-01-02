import type { Guild } from "../schemas/guild.ts";

export const isPremium = (guild: Pick<Guild, "premium" | "premiumExpiresAt"> | null, now: number): boolean =>
  guild !== null &&
  guild.premium === true &&
  (guild.premiumExpiresAt === null || guild.premiumExpiresAt.getTime() > now);
