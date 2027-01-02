import { NodeRuntime } from "@effect/platform-node";
import { Effect, Layer } from "effect";
import { commands } from "./commands/index.ts";
import { AppConfig } from "./config/app-config.ts";
import { PRODUCTION_APPLICATION_ID } from "./constants/discord.ts";
import { EMOJIS, TEXT_EMOJIS } from "./constants/emojis.ts";
import { DiscordError } from "./errors/discord-error.ts";
import { Discord } from "./services/discord.ts";

const textEmojiIds = [...JSON.stringify(TEXT_EMOJIS).matchAll(/:(\d{17,20})>/g)].map(([, id = ""]) => id);
const emojiIds = [...new Set([...Object.values(EMOJIS), ...textEmojiIds])];

const downloadEmoji = (id: string) =>
  Effect.tryPromise({
    try: async () => {
      const response = await fetch(`https://cdn.discordapp.com/emojis/${id}.png?size=96`);
      if (!response.ok) throw new Error(`The emoji download answered with status ${response.status}`);
      return `data:image/png;base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
    },
    catch: (cause) => new DiscordError({ operation: "downloadEmoji", code: null, status: null, cause }),
  });

const copyEmojis = Effect.gen(function* () {
  const { applicationId } = yield* AppConfig;
  const { call } = yield* Discord;
  const { items } = yield* call("emojis", (api) => api.applications.getEmojis(applicationId));
  const present = new Set(items.map(({ name }) => name));
  const missing = emojiIds.filter((id) => !present.has(`e_${id}`));
  yield* Effect.forEach(
    missing,
    (id) =>
      downloadEmoji(id).pipe(
        Effect.flatMap((image) =>
          call("createEmoji", (api) =>
            api.applications.createEmoji(applicationId, { name: `e_${id}`, image }),
          ),
        ),
        Effect.catch((error) => Effect.logWarning(`Emoji ${id} could not be copied`, error)),
      ),
    { discard: true },
  );
  yield* Effect.logInfo(`${missing.length} emojis were missing on this application`);
});

const register = Effect.gen(function* () {
  const { applicationId } = yield* AppConfig;
  const { call } = yield* Discord;
  const registered = yield* call("registerCommands", (api) =>
    api.applicationCommands.bulkOverwriteGlobalCommands(
      applicationId,
      commands.map(({ data }) => data),
    ),
  );
  yield* Effect.logInfo(`${registered.length} commands are registered`);
  if (applicationId !== PRODUCTION_APPLICATION_ID) yield* copyEmojis;
});

register.pipe(Effect.provide(Discord.layer.pipe(Layer.provideMerge(AppConfig.layer))), NodeRuntime.runMain);
