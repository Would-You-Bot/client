import { API } from "@discordjs/core/http-only";
import { DiscordAPIError, type RawFile, REST } from "@discordjs/rest";
import {
  type APIApplicationCommand,
  type APIInteraction,
  type APIInteractionResponse,
  type APIMessage,
  MessageFlags,
  type RESTPostAPIChatInputApplicationCommandsJSONBody,
  Routes,
} from "discord-api-types/v10";
import { Context, Effect, Layer, Redacted, Schedule } from "effect";
import { AppConfig } from "../config/app-config.ts";
import { PRODUCTION_APPLICATION_ID, UNKNOWN_WEBHOOK } from "../constants/discord.ts";
import { DiscordError } from "../errors/discord-error.ts";
import type { OutgoingMessage } from "../types/message.ts";

type InteractionRef = Pick<APIInteraction, "id" | "token" | "application_id">;

export class Discord extends Context.Service<
  Discord,
  {
    readonly call: <A>(operation: string, run: (api: API) => Promise<A>) => Effect.Effect<A, DiscordError>;
    readonly commands: Effect.Effect<ReadonlyArray<APIApplicationCommand>, DiscordError>;
    readonly registerCommands: (
      commands: ReadonlyArray<RESTPostAPIChatInputApplicationCommandsJSONBody>,
    ) => Effect.Effect<ReadonlyArray<APIApplicationCommand>, DiscordError>;
    readonly localize: <A>(payload: A) => A;
    readonly respond: (
      interaction: InteractionRef,
      response: APIInteractionResponse,
    ) => Effect.Effect<void, DiscordError>;
    readonly editReply: (
      interaction: InteractionRef,
      message: OutgoingMessage,
    ) => Effect.Effect<APIMessage, DiscordError>;
    readonly followUp: (
      interaction: InteractionRef,
      message: OutgoingMessage,
    ) => Effect.Effect<APIMessage, DiscordError>;
    readonly originalReply: (interaction: InteractionRef) => Effect.Effect<APIMessage, DiscordError>;
  }
>()("@would-you/interactions/services/Discord") {
  static readonly layer = Layer.effect(
    Discord,
    Effect.gen(function* () {
      const { applicationId, discordApiUrl, token } = yield* AppConfig;
      const rest = new REST({
        api: discordApiUrl,
        version: "10",
        timeout: 30_000,
        globalRequestsPerSecond: Number.POSITIVE_INFINITY,
      }).setToken(Redacted.value(token));
      const api = new API(rest);

      const call = <A>(operation: string, run: (api: API) => Promise<A>) =>
        Effect.tryPromise({
          try: () => run(api),
          catch: (cause) =>
            new DiscordError({
              operation,
              code: cause instanceof DiscordAPIError ? (cause.code ?? null) : null,
              status: cause instanceof DiscordAPIError ? cause.status : null,
              cause,
            }),
        }).pipe(Effect.withSpan(`Discord.${operation}`));

      const copiedEmojis = yield* applicationId === PRODUCTION_APPLICATION_ID
        ? Effect.succeed(new Map<string, string>())
        : call("emojis", (client) => client.applications.getEmojis(applicationId)).pipe(
            Effect.map(
              ({ items }) =>
                new Map(
                  items.flatMap(({ id, name }) =>
                    name?.startsWith("e_") ? [[name.slice(2), id] as const] : [],
                  ),
                ),
            ),
          );

      const localize = <A>(payload: A): A =>
        copiedEmojis.size === 0
          ? payload
          : JSON.parse(JSON.stringify(payload).replace(/\d{17,20}/g, (id) => copiedEmojis.get(id) ?? id));

      const send = (
        operation: string,
        method: "post" | "patch",
        route: `/${string}`,
        { files, ...message }: OutgoingMessage,
      ) =>
        call(operation, async () => {
          const attachments = files?.map(({ name }: RawFile, index) => ({
            id: String(index),
            filename: name,
          }));
          const body = localize({ ...message, ...(attachments === undefined ? {} : { attachments }) });
          return (await rest[method](route, {
            body,
            auth: false,
            ...(files === undefined ? {} : { files }),
          })) as APIMessage;
        }).pipe(
          Effect.retry({
            times: 4,
            schedule: Schedule.exponential("200 millis"),
            while: ({ code }) => code === UNKNOWN_WEBHOOK,
          }),
        );

      const [commands, forgetCommands] = yield* Effect.cachedInvalidateWithTTL(
        call("commands", (client) =>
          client.applicationCommands.getGlobalCommands(applicationId, { with_localizations: true }),
        ),
        "10 minutes",
      );

      return Discord.of({
        call,
        commands: commands.pipe(Effect.tapError(() => forgetCommands)),
        registerCommands: (wanted) =>
          call("registerCommands", (client) =>
            client.applicationCommands.bulkOverwriteGlobalCommands(applicationId, [...wanted]),
          ).pipe(Effect.tap(() => forgetCommands)),
        localize,
        respond: ({ id, token: interactionToken }, response) =>
          call("respond", () =>
            rest.post(Routes.interactionCallback(id, interactionToken), {
              body: localize(response),
              auth: false,
            }),
          ).pipe(Effect.asVoid),
        editReply: (interaction, message) =>
          send("editReply", "patch", Routes.webhookMessage(interaction.application_id, interaction.token), {
            ...message,
            flags: (message.flags ?? 0) & ~MessageFlags.Ephemeral,
          }),
        followUp: (interaction, message) =>
          send("followUp", "post", Routes.webhook(interaction.application_id, interaction.token), message),
        originalReply: (interaction) =>
          call("originalReply", (client) =>
            client.interactions.getOriginalReply(interaction.application_id, interaction.token),
          ),
      });
    }),
  );
}
