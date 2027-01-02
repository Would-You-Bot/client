import type { GuildSummary } from "@would-you/events";
import type {
  GatewayGuildCreateDispatchData,
  GatewayGuildDeleteDispatchData,
  GatewayGuildUpdateDispatchData,
} from "discord-api-types/v10";
import { FEATURED_GUILD_FEATURES } from "../constants/gateway.ts";

type UpdatedGuild = GatewayGuildUpdateDispatchData;

const isFeatured = (guild: GuildSummary) =>
  FEATURED_GUILD_FEATURES.some((feature) => guild.features.includes(feature));

const summarize = (guild: UpdatedGuild, memberCount: number): GuildSummary => ({
  id: guild.id,
  name: guild.name,
  icon: guild.icon,
  ownerId: guild.owner_id,
  memberCount,
  features: guild.features,
  vanityUrlCode: guild.vanity_url_code,
});

export class GuildTracker {
  readonly #guilds = new Map<string, GuildSummary | null>();

  get size(): number {
    return this.#guilds.size;
  }

  get memberCount(): number {
    return this.#guilds.values().reduce((total, guild) => total + (guild?.memberCount ?? 0), 0);
  }

  get featured(): ReadonlyArray<GuildSummary> {
    return [...this.#guilds.values()].filter(
      (guild) => guild !== null && isFeatured(guild),
    ) as GuildSummary[];
  }

  ready(guildIds: ReadonlyArray<string>): void {
    const reconnected = this.#guilds.size > 0;
    const current = new Set(guildIds);
    for (const id of this.#guilds.keys()) if (!current.has(id)) this.#guilds.delete(id);
    if (!reconnected) for (const id of guildIds) this.#guilds.set(id, null);
  }

  create(guild: GatewayGuildCreateDispatchData): GuildSummary | null {
    const known = this.#guilds.has(guild.id);
    if (guild.unavailable) {
      if (!known) this.#guilds.set(guild.id, null);
      return null;
    }
    const summary = summarize(guild, guild.member_count);
    this.#guilds.set(guild.id, summary);
    return known ? null : summary;
  }

  update(guild: UpdatedGuild): void {
    this.#guilds.set(guild.id, summarize(guild, this.#guilds.get(guild.id)?.memberCount ?? 0));
  }

  delete(guild: GatewayGuildDeleteDispatchData): GuildSummary | null {
    if (guild.unavailable) return null;
    const summary = this.#guilds.get(guild.id) ?? null;
    this.#guilds.delete(guild.id);
    return summary;
  }

  changeMembers(guildId: string, by: 1 | -1): GuildSummary | null {
    const guild = this.#guilds.get(guildId);
    if (!guild) return null;
    const updated = { ...guild, memberCount: guild.memberCount + by };
    this.#guilds.set(guildId, updated);
    return updated;
  }
}
