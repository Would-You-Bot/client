import type { Entitlement } from "discord.js";
import "dotenv/config";
import type { Event } from "../interfaces";
import type WouldYou from "../util/wouldYou";

const event: Event = {
  event: "entitlementDelete",
  execute: async (client: WouldYou, entitlement: Entitlement) => {
    if (!entitlement.guildId) return;

    await client.database.updateGuild(entitlement.guildId, {
      premium: 0,
      premiumExpiration: null,
      premiumUser: null,
    });
  },
};

export default event;
