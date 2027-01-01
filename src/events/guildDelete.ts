import { captureException } from "@sentry/node";
import { type Guild, WebhookClient } from "discord.js";
import "dotenv/config";
import type { Event } from "../interfaces";
import { Colors, panel, v2 } from "../util/Components";
import { GuildModel } from "../util/Models/guildModel";
import { WebhookCache } from "../util/Models/webhookCache";
import type WouldYou from "../util/wouldYou";

const event: Event = {
  event: "guildDelete",
  execute: async (client: WouldYou, guild: Guild) => {
    if (!guild?.name) return;

    const result = await client.cluster.broadcastEval(
      (c) => c.guilds.cache.size,
    );

    const serverCount = result.reduce((prev, val) => prev + val, 0);

    const guildData = await GuildModel.findOneAndUpdate(
      { guildID: guild.id, dailyMsg: true },
      { dailyMsg: false },
    );

    await WebhookCache.findOneAndDelete({
      channelId: guildData?.dailyChannel,
    });

    await client.database.deleteGuild(guild?.id, true);

    const webhookPrivate = new WebhookClient({
      url: process.env.LOG_PRIVATE as string,
    });

    let features = "";
    if (
      guild.features?.includes("VERIFIED") ||
      guild.features.includes("PARTNERED")
    ) {
      features = guild.features.includes("VERIFIED")
        ? "<:verified_green:1072265950134550548>"
        : "<:partner:1072265822577360982>";
    }

    const details = [
      `**Name**\n${guild.name}`,
      `**ID**\n${guild.id}`,
      `**Users**\n${guild.memberCount.toLocaleString()}`,
      `**Server Owner**\n${guild.ownerId}`,
      ...(features ? [`**Features**\n${features}`] : []),
    ].join("\n\n");

    const privateCard = panel({
      title: "← Left Server",
      description: details,
      color: Colors.red,
      thumbnail: guild.iconURL({ extension: "png" }) ?? undefined,
    });

    await webhookPrivate.send({
      avatarURL: "https://wouldyoubot.gg/Logo.png",
      username: "Would You",
      ...v2(privateCard),
      allowedMentions: { parse: [] },
    });

    if (!global?.devBot) {
      const webhookClient = new WebhookClient({
        url: process.env.LOG_GUILDS as string,
      });

      const logCard = panel({
        description: `<:BadCheck:1025490660968628436> Left ${guild.name} ${features}. I'm now in ${serverCount} guilds.`,
        color: Colors.red,
        thumbnail:
          guild.iconURL({ extension: "webp", size: 1024 }) ?? undefined,
      });

      await webhookClient
        .send({
          ...v2(logCard),
          username: guild.name
            .replace("Discord", "")
            .replace("discord", "")
            .replace("Everyone", "")
            .replace("everyone", ""),
          avatarURL:
            guild.iconURL({ extension: "webp", size: 1024 }) || undefined,
          allowedMentions: { parse: [] },
        })
        .catch((err) => captureException(err));
    }
  },
};

export default event;
