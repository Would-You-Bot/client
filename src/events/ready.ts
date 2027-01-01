import { captureException } from "@sentry/node";
import { Redis } from "@upstash/redis";
import axios from "axios";
import { gray, green, red, white } from "chalk-advanced";
import {
  Routes,
  type RESTPostAPIApplicationCommandsJSONBody,
} from "discord.js";
import "dotenv/config";
import type { Event } from "../interfaces/event";
import type WouldYou from "../util/wouldYou";

const REGISTER_DELAY_MS = 2500;
const HOUR_MS = 3_600_000;
const SERVER_LOAD_DELAY_MS = 300_000;
const SERVER_LOAD_INTERVAL_MS = HOUR_MS / 2;
const TOPGG_URL = "https://top.gg/api/bots/981649513427111957/stats";
const FEATURED_KEY = "server_count";

function logStatus(message: string, color = green) {
  console.log(`${white("Would You?")} ${gray(">")} ${color(message)}`);
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function registerCommands(
  client: WouldYou,
  commands: RESTPostAPIApplicationCommandsJSONBody[],
  guildId?: string,
) {
  if (!client.user?.id) return;
  const route = guildId
    ? Routes.applicationGuildCommands(client.user.id, guildId)
    : Routes.applicationCommands(client.user.id);
  await client.rest.put(route, { body: commands });
}

async function syncFeaturedServers(client: WouldYou, redis: Redis) {
  const serverCollections = await client.cluster.broadcastEval((c) =>
    c.guilds.cache.filter(
      (guild) =>
        guild.features.includes("PARTNERED") ||
        guild.features.includes("VERIFIED"),
    ),
  );
  const servers = serverCollections.flat().map((server) => ({
    name: server.name,
    id: server.id,
    features: server.features,
    memberCount: server.memberCount,
    iconURL: server.iconURL,
    vanityURLCode: server.vanityURLCode,
  }));
  await redis.set(FEATURED_KEY, JSON.stringify(servers));
}

async function postTopggStats(client: WouldYou) {
  const counts = await client.cluster.broadcastEval(
    (c) => c.guilds.cache.size,
  );
  const serverCount = counts.reduce((total, count) => total + count, 0);
  await axios({
    method: "POST",
    url: TOPGG_URL,
    headers: {
      Authorization: process.env.TOPGG_TOKEN,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    data: { server_count: serverCount },
  });
}

function startBackgroundJobs(client: WouldYou, redis: Redis) {
  const syncServers = () =>
    syncFeaturedServers(client, redis).catch((err) => captureException(err));
  const updateStats = () =>
    postTopggStats(client).catch((err) => captureException(err));

  setInterval(updateStats, HOUR_MS);
  setTimeout(syncServers, SERVER_LOAD_DELAY_MS);
  setInterval(syncServers, SERVER_LOAD_INTERVAL_MS);
}

async function registerProduction(
  client: WouldYou,
  commands: RESTPostAPIApplicationCommandsJSONBody[],
) {
  const redis = new Redis({
    url: process.env.REDIS_URL!,
    token: process.env.REDIS_TOKEN!,
  });

  client.server.startServer();
  startBackgroundJobs(client, redis);
  await registerCommands(client, commands);
  logStatus("Successfully registered commands globally");
}

async function registerDevelopment(
  client: WouldYou,
  commands: RESTPostAPIApplicationCommandsJSONBody[],
) {
  const guildId = process.env.TEST_GUILD_ID;
  if (!guildId) {
    logStatus(
      "Looks like your bot is not in production mode and you don't have a guild id set in .env",
      red,
    );
    return;
  }

  await registerCommands(client, commands, guildId);
  logStatus("Successfully registered commands locally");
}

async function initialize(client: WouldYou) {
  const commands = Array.from(
    client.commands.filter((command) => command.requireGuild === true).values(),
  ).map((command) => command.data.toJSON()) as RESTPostAPIApplicationCommandsJSONBody[];

  if (process.env.PRODUCTION === "true") {
    await registerProduction(client, commands);
  } else {
    await registerDevelopment(client, commands);
  }
}

const event: Event = {
  event: "clientReady",
  execute: async (client: WouldYou) => {
    if (client.cluster.id !== 0) return;
    await wait(REGISTER_DELAY_MS);
    await initialize(client).catch((err) => captureException(err));
  },
};

export default event;
