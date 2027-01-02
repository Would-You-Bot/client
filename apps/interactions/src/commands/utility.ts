import { Subscriptions } from "@would-you/billing";
import { GatewayShards, Guilds } from "@would-you/database";
import { Clock, Effect } from "effect";
import { guidePanel } from "../cards/guide.ts";
import { helpPanel } from "../cards/help.ts";
import { placeholdersPanel } from "../cards/placeholders.ts";
import { COLORS } from "../constants/colors.ts";
import { EMOJIS, TEXT_EMOJIS } from "../constants/emojis.ts";
import { STATUS_URL, SUPPORT_URL, VOTE_URL, WEBSITE_URL } from "../constants/links.ts";
import { Discord } from "../services/discord.ts";
import { Welcomes } from "../services/welcomes.ts";
import type { Command } from "../types/handler.ts";
import { commandData } from "../utils/command-data.ts";
import { linkButton, panel, relativeTime, row, v2 } from "../utils/components.ts";
import { reply, replyNotice } from "../utils/replies.ts";
import { createdAt, shardOf } from "../utils/snowflake.ts";

const startedAt = new Date();

const guide: Command = {
  access: "server",
  cooldown: true,
  data: commandData("guide", "Shows you how to use the bot", {
    localizations: {
      de: "Zeigt dir, wie du den Bot benutzt",
      "es-ES": "Te enseña a usar el bot",
      fr: "Te montre comment utiliser le bot",
      it: "Ti mostra come usare il bot",
    },
  }),
  run: Effect.fn("commands.guide")(function* ({ t }) {
    return reply(v2(guidePanel(t, "start", yield* (yield* Discord).commands)));
  }),
};

const help: Command = {
  access: "server",
  cooldown: true,
  data: commandData("help", "Shows a list of all the 'Would You' commands", {
    localizations: {
      de: "Zeigt eine Liste aller „Would You“-Befehle an",
      "es-ES": "Muestra una lista de todos los comandos de Would You",
      fr: "Affiche la liste de toutes les commandes Would You",
      it: "Mostra un elenco di tutti i comandi di Would You",
    },
  }),
  run: Effect.fn("commands.help")(function* ({ t }) {
    return reply(v2(helpPanel(t, yield* (yield* Discord).commands)));
  }),
};

const info: Command = {
  access: "server",
  cooldown: true,
  data: commandData("info", "Gives you information about the bot", {
    localizations: {
      de: "Gibt dir Informationen über den Bot",
      "es-ES": "Muestra información sobre el bot",
      fr: "Te donne des informations sur le bot",
      it: "Ti dà informazioni sul bot",
    },
  }),
  run: Effect.fn("commands.info")(function* ({ premium, t }) {
    const shards = yield* (yield* GatewayShards).list;
    const total = (key: "guildCount" | "memberCount") =>
      shards.reduce((sum, shard) => sum + shard[key], 0).toLocaleString("en-US");
    return reply(
      v2(
        panel({
          title: "Info about Would You",
          description: [
            `**Devs:** ${TEXT_EMOJIS.team.join("")}`,
            `**Servers:** ${total("guildCount")} | **Users:** ${total("memberCount")}`,
            `**Shards:** ${shards.length} | **Last Restart:** ${relativeTime(startedAt)}`,
          ].join("\n"),
          footer: `Server Premium Status: ${premium ? t("Premium.tier1") : "Free"}`,
          rows: [
            row(
              linkButton("Website", WEBSITE_URL),
              linkButton("Support", SUPPORT_URL),
              linkButton("Status", STATUS_URL),
            ),
          ],
        }),
      ),
    );
  }),
};

const latencyText = (milliseconds: number) => (milliseconds < 0 ? "**–**" : `**${milliseconds}**ms`);

const ping: Command = {
  access: "server",
  cooldown: true,
  data: commandData("ping", "Checks how fast the bot responds", {
    localizations: {
      de: "Prüft, wie schnell der Bot antwortet",
      "es-ES": "Comprueba lo rápido que responde el bot",
      fr: "Vérifie la vitesse de réponse du bot",
      it: "Controlla quanto velocemente risponde il bot",
    },
  }),
  run: Effect.fn("commands.ping")(function* ({ guild, interaction, t }) {
    const now = yield* Clock.currentTimeMillis;
    const shards = yield* (yield* GatewayShards).list;
    const shard = shards.find(({ shardId }) => shardId === shardOf(guild.guildId, shards.length));
    return reply(
      v2(
        panel({
          title: t("Ping.embed.title"),
          description: [
            `**${t("Ping.embed.client")}**\n> **${Math.abs(now - createdAt(interaction.id))}**ms`,
            `**${t("Ping.embed.api")}**\n> ${latencyText(shard?.ping ?? -1)}`,
          ].join("\n\n"),
          footer: t("Ping.embed.footer"),
          timestamp: true,
          rows: [row(linkButton(t("Ping.button.title"), "https://discordstatus.com/", "💻"))],
        }),
        { ephemeral: true },
      ),
    );
  }),
};

const placeholders: Command = {
  access: "server",
  cooldown: true,
  data: commandData(
    "placeholders",
    "Gives you a list of placeholders that you can use in your welcome messages",
    {
      localizations: {
        de: "Gibt dir eine Liste der Platzhalter für deine Willkommensnachrichten",
        "es-ES": "Te da una lista de marcadores de posición que puedes usar en tus mensajes de bienvenida",
        fr: "Affiche la liste des variables utilisables dans tes messages de bienvenue",
        it: "Ti dà un elenco di segnaposto da usare nei messaggi di benvenuto",
      },
    },
  ),
  run: Effect.fn("commands.placeholders")(function* ({ guild, t, user }) {
    const server = yield* (yield* Welcomes).server(guild.guildId);
    return reply(v2(placeholdersPanel(t, user, server), { ephemeral: true }));
  }),
};

const support: Command = {
  access: "anyone",
  cooldown: true,
  data: commandData("support", "Gives you a link to get help", {
    directMessages: true,
    localizations: {
      de: "Gibt dir einen Link, über den du Hilfe bekommst",
      "es-ES": "Te da un enlace para obtener ayuda",
      fr: "Te donne un lien pour obtenir de l'aide",
      it: "Ti dà un link per ricevere aiuto",
    },
  }),
  run: ({ t }) =>
    Effect.succeed(
      reply(
        v2(
          panel({
            title: t("Support.embed.title"),
            description: t("Support.embed.description"),
            color: COLORS.danger,
            footer: t("Support.embed.footer"),
            timestamp: true,
            rows: [row(linkButton("Support Server", SUPPORT_URL, "💻"))],
          }),
        ),
      ),
    ),
};

const sync: Command = {
  access: "settings",
  data: commandData("sync", "Sync the current server's premium status", {
    localizations: {
      de: "Synchronisiert den Premium-Status dieses Servers",
      "es-ES": "Sincroniza el estado premium del servidor actual",
      fr: "Synchronise le statut premium du serveur actuel",
      it: "Sincronizza lo stato Premium di questo server",
    },
  }),
  run: Effect.fn("commands.sync")(function* ({ guild }) {
    const subscription = yield* (yield* Subscriptions).findActive(guild.guildId);
    if (subscription === null) {
      return replyNotice("You currently don't have any active subscriptions to sync!", "warning");
    }
    yield* (yield* Guilds).grantPremium(guild.guildId, subscription);
    return replyNotice("Successfully synced your premium subscription data!", "success");
  }),
};

const vote: Command = {
  access: "server",
  cooldown: true,
  data: commandData("vote", "Displays the link to vote for the bot", {
    localizations: {
      de: "Zeigt den Link an, über den du für den Bot abstimmen kannst",
      "es-ES": "Muestra el enlace para votar por el bot",
      fr: "Affiche le lien pour voter pour le bot",
      it: "Mostra il link per votare per il bot",
    },
  }),
  run: ({ t }) =>
    Effect.succeed(
      reply(
        v2(
          panel({
            title: t("Vote.embed.name"),
            description: t("Vote.embed.description"),
            color: COLORS.pink,
            rows: [row(linkButton(t("Vote.button.label"), VOTE_URL, EMOJIS.topgg))],
          }),
          { ephemeral: true },
        ),
      ),
    ),
};

export const utilityCommands: ReadonlyArray<Command> = [
  guide,
  help,
  info,
  ping,
  placeholders,
  support,
  sync,
  vote,
];
