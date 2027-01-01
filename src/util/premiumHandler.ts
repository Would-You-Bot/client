import type WouldYou from "./wouldYou";

export default class PremiumHandler {
  private client: WouldYou;
  constructor(client: WouldYou) {
    this.client = client;
  }

  async check(guildId: string | null) {
    if (!guildId) {
      return {
        result: false,
        type: ":x:",
        rawType: 0,
        expiration: null,
        user: null,
      };
    }

    const guild = await this.client.database.getGuild(guildId, false);
    const expiration = guild?.premiumExpiration
      ? new Date(guild.premiumExpiration)
      : null;

    if (expiration && expiration.getTime() < Date.now()) {
      await this.client.database.updateGuild(guildId, {
        premium: 0,
        premiumExpiration: null,
        premiumUser: null,
      });

      return {
        result: false,
        type: ":x:",
        rawType: 0,
        expiration: null,
        user: null,
      };
    }

    if (guild?.premium === 1)
      return {
        result: true,
        type: this.client.translation.get(
          guild?.language ?? "en_EN",
          `Premium.tier${guild?.premium}`,
        ),
        rawType: guild?.premium,
        expiration,
        user: guild?.premiumUser,
      };

    return {
      result: false,
      type: ":x:",
      rawType: 0,
      expiration,
      user: guild?.premiumUser,
    };
  }
}
