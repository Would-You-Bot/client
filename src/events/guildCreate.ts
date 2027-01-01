import { captureException } from "@sentry/node";
import { type Guild, WebhookClient } from "discord.js";
import "dotenv/config";
import type { Event } from "../interfaces";
import { Colors, panel, v2 } from "../util/Components";
import type WouldYou from "../util/wouldYou";

const event: Event = {
  event: "guildCreate",
  execute: async (client: WouldYou, guild: Guild) => {
    if (!guild?.name) return;

    const result = await client.cluster.broadcastEval(
      (c) => c.guilds.cache.size,
    );

    const serverCount = result.reduce((prev, val) => prev + val, 0);

    await client.database.getGuild(guild?.id, true);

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
      title: "→ Joined Server",
      description: details,
      color: Colors.brand,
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
        description: `<:GoodCheck:1025490645525209148> Joined ${guild.name} ${features}. I'm now in ${serverCount} guilds.`,
        color: Colors.brand,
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
