import { GatewayIntentBits } from "discord-api-types/v10";

export const INTENTS = GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers;

export const ACTIVITIES = [
  "Would You Rather",
  "Truth or Dare",
  "What Would You Do",
  "Higher or Lower",
  "Never Have I Ever",
  "Question of the day",
] as const;

export const FEATURED_GUILD_FEATURES = ["VERIFIED", "PARTNERED"] as const;
