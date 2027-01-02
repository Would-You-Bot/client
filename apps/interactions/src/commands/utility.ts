import { Subscriptions } from "@would-you/billing";
import { GatewayShards, Guilds } from "@would-you/database";
import { Clock, Effect } from "effect";
import { helpPanel } from "../cards/help.ts";
import { placeholdersPanel } from "../cards/placeholders.ts";
import { COLORS } from "../constants/colors.ts";
import { EMOJIS, TEXT_EMOJIS } from "../constants/emojis.ts";
import { GUIDE_IMAGE_URL, STATUS_URL, SUPPORT_URL, VOTE_URL, WEBSITE_URL } from "../constants/links.ts";
import { Discord } from "../services/discord.ts";
import { Welcomes } from "../services/welcomes.ts";
import type { Command } from "../types/handler.ts";
import { commandData } from "../utils/command-data.ts";
import { collapsible, linkButton, panel, relativeTime, row, text, v2 } from "../utils/components.ts";
import { reply, replyNotice } from "../utils/replies.ts";
import { createdAt, shardOf } from "../utils/snowflake.ts";

const startedAt = new Date();

const guide: Command = {
  access: "server",
  cooldown: true,
  data: commandData("guide", "Shows you how to use the bot", {
    localizations: {
      de: "Anleitung, um den Bot zu verwenden und die Aktivität zu erhöhen",
      "es-ES": "Guía para usar el bot y aumentar la actividad",
      fr: "Un guide simple sur la façon d'utiliser le bot pour augmenter l'activité",
      it: "Guida su come utilizzare il bot e aumentare l'attività",
    },
  }),
  run: ({ t }) => {
    const section = (number: 1 | 2 | 3) => ({
      label: t(`Guide.embed.name${number}`),
      description: t(`Guide.embed.value${number}`).slice(0, 100),
      expanded: number === 1,
      children: [text(t(`Guide.embed.value${number}`))],
    });
    return Effect.succeed(
      reply(
        v2(
          panel({
            title: t("Guide.embed.title"),
            description: t("Guide.embed.description"),
            image: GUIDE_IMAGE_URL,
            footer: t("Guide.embed.footer"),
            timestamp: true,
            children: [collapsible([section(1), section(2), section(3)])],
          }),
        ),
      ),
    );
  },
};

const help: Command = {
  access: "server",
  cooldown: true,
  data: commandData("help", "Shows a list of all the 'Would You' commands", {
    localizations: {
      de: "Zeigt eine Liste aller Befehle an",
      "es-ES": "Muestra una lista de cada comando",
      fr: "Affiche une liste de toutes les commandes",
      it: "Mostra un elenco di tutti i comandi",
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
      de: "Zeigt einige Informationen über den Bot",
      "es-ES": "Muestra información sobre el bot",
      fr: "Affiche des informations sur le bot",
      it: "Mostra alcune informazioni sul bot",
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
      de: "Zeigt den Ping des Clients an",
      "es-ES": "Muestra el ping del cliente",
      fr: "Affiche le ping du client",
      it: "Mostra il ping del client",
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
        de: "Gibt dir eine Liste von Platzhaltern, die du in deinen Willkommensnachrichten verwenden kannst",
        "es-ES": "Te da una lista de marcadores de posición que puedes usar en tus mensajes de bienvenida",
        fr: "Vous donne une liste de placeholders que vous pouvez utiliser dans vos messages de bienvenue",
        it: "Ti fornisce un elenco di segnaposto che puoi utilizzare nei tuoi messaggi di benvenuto",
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
      de: "Link zu unserem Support Server",
      "es-ES": "Link para nuestro servidor de soporte",
      fr: "Lien vers notre serveur d'assistance",
      it: "Link al nostro server di supporto",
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
      de: "Synchronisiere den aktuellen Premium-Status des Servers",
      "es-ES": "Sincronizar el estado premium actual del servidor",
      fr: "Synchronise le statut premium actuel du serveur",
      it: "Sincronizza lo stato premium attuale del server",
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
      de: "Zeigt den Link zum Abstimmen für den Bot an",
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
