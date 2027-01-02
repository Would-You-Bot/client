import { translator } from "@would-you/content";
import { Cooldowns, Guilds, Users } from "@would-you/database";
import { DEFAULT_LANGUAGE, isPremium } from "@would-you/domain";
import {
  type APIApplicationCommandInteraction,
  type APIChatInputApplicationCommandInteraction,
  type APIInteraction,
  type APIMessageComponentInteraction,
  type APIModalSubmitInteraction,
  ApplicationCommandType,
  InteractionResponseType,
  InteractionType,
} from "discord-api-types/v10";
import { Clock, Context, Effect, FiberSet, Layer } from "effect";
import { dailyProblemNotice, errorNotice } from "../cards/notices.ts";
import { permissionPanel } from "../cards/settings/layout.ts";
import { commands } from "../commands/index.ts";
import { components, modals } from "../components/index.ts";
import { SUPPORT_URL } from "../constants/links.ts";
import type { Access, Handled, HandlerContext, HandlerServices, Reply } from "../types/handler.ts";
import { relativeTime, v2 } from "../utils/components.ts";
import { type Cooldown, commandCooldown, replayCooldown } from "../utils/cooldowns.ts";
import { createFinder } from "../utils/find-handler.ts";
import { canManage, channelIdOf, isInstalledInServer } from "../utils/interactions.ts";
import { languageOf } from "../utils/locale.ts";
import { reply, replyNotice } from "../utils/replies.ts";
import { commandUsage, componentUsage, type Usage } from "../utils/usage.ts";
import { Discord } from "./discord.ts";

const RESPONSE_DEADLINE = "2600 millis";
const FOLLOW_UP_DELAY = "150 millis";
const SERVER_ONLY = `This command is only usable on a Discord Server!\nYou want to test Would You? Join the support server!\n${SUPPORT_URL}`;

const commandsByName = new Map(commands.map((command) => [command.data.name, command]));
const findComponent = createFinder(components);
const findModal = createFinder(modals);

const isDeferred = ({ type }: Reply["response"]): boolean =>
  type === InteractionResponseType.DeferredChannelMessageWithSource;

const isChatInput = (
  interaction: APIApplicationCommandInteraction,
): interaction is APIChatInputApplicationCommandInteraction =>
  interaction.data.type === ApplicationCommandType.ChatInput;

const describe = (interaction: APIInteraction): string =>
  interaction.type === InteractionType.ApplicationCommand
    ? `/${interaction.data.name}`
    : interaction.type === InteractionType.MessageComponent ||
        interaction.type === InteractionType.ModalSubmit
      ? interaction.data.custom_id
      : String(interaction.type);

export class Interactions extends Context.Service<
  Interactions,
  {
    readonly handle: (interaction: APIInteraction) => Effect.Effect<Reply["response"]>;
    readonly answer: (interaction: APIInteraction) => Effect.Effect<void>;
  }
>()("@would-you/interactions/services/Interactions") {
  static readonly layer = Layer.effect(
    Interactions,
    Effect.gen(function* () {
      const services = yield* Effect.context<HandlerServices>();
      const discord = yield* Discord;
      const guilds = yield* Guilds;
      const users = yield* Users;
      const cooldowns = yield* Cooldowns;
      const inBackground = yield* FiberSet.makeRuntime<never>();

      const createContext = Effect.fn("Interactions.context")(function* <Interaction extends APIInteraction>(
        interaction: Interaction,
      ) {
        const user = interaction.member?.user ?? interaction.user;
        if (user === undefined) return yield* Effect.die(new Error("An interaction arrived without a user"));
        const guildId = isInstalledInServer(interaction) ? interaction.guild_id : undefined;
        const guild =
          guildId === undefined
            ? null
            : yield* interaction.type === InteractionType.ApplicationCommand
                ? guilds.touch(guildId)
                : guilds.ensure(guildId);
        const language = guild?.language ?? (yield* users.find(user.id))?.language ?? DEFAULT_LANGUAGE;
        return {
          interaction,
          user,
          guild,
          language,
          premium: isPremium(guild, yield* Clock.currentTimeMillis),
          t: translator(language),
        } satisfies HandlerContext<Interaction>;
      });

      const authorize = <Interaction extends APIInteraction>(
        handler: Access<HandlerContext<Interaction>>,
        context: HandlerContext<Interaction>,
        argument: string,
      ): Handled => {
        if (handler.access === "anyone") return handler.run(context, argument);
        const { guild, interaction, t } = context;
        if (guild === null) return Effect.succeed(replyNotice(SERVER_ONLY, "warning"));
        if (handler.access === "settings" && !canManage(interaction, guild)) {
          return Effect.succeed(reply(v2(permissionPanel(t, guild), { ephemeral: true })));
        }
        return handler.run({ ...context, guild }, argument);
      };

      const startCooldown = Effect.fn("Interactions.cooldown")(function* (cooldown: Cooldown | null) {
        if (cooldown === null || cooldown.durationMs <= 0) return null;
        const endsAt = yield* cooldowns.start(cooldown.key, cooldown.durationMs);
        return endsAt === null
          ? null
          : replyNotice(`${cooldown.message} ${relativeTime(endsAt)}!`, "warning");
      });

      const count = (userId: string, usage: Usage | null) => {
        if (usage === null) return;
        inBackground(
          users
            .countUse(userId, usage.game, usage.stat)
            .pipe(Effect.catch((error) => Effect.logWarning("A use could not be counted", error))),
        );
      };

      const reportDailyProblem = (context: HandlerContext<APIInteraction>, result: Reply): Reply => {
        const { guild, interaction } = context;
        const problem = guild?.dailyError;
        if (guild == null || problem == null || result.response.type === InteractionResponseType.Modal)
          return result;
        return {
          response: result.response,
          after: Effect.andThen(
            result.after ?? Effect.void,
            Effect.andThen(
              discord.followUp(interaction, dailyProblemNotice(problem)),
              guilds.update(guild.guildId, { dailyError: null }),
            ),
          ),
        };
      };

      const runCommand = Effect.fn("Interactions.command")(function* (
        interaction: APIChatInputApplicationCommandInteraction,
      ) {
        const command = commandsByName.get(interaction.data.name);
        if (command === undefined) return replyNotice("This command no longer exists.", "warning");
        const context = yield* createContext(interaction);
        const { guild, user } = context;
        if (command.cooldown && guild !== null) {
          const waiting = yield* startCooldown(
            commandCooldown({ guild, userId: user.id }, command.data.name),
          );
          if (waiting !== null) return waiting;
        }
        count(user.id, commandUsage(command.data.name));
        return reportDailyProblem(context, yield* authorize(command, context, ""));
      });

      const runComponent = Effect.fn("Interactions.component")(function* (
        interaction: APIMessageComponentInteraction,
      ) {
        const match = findComponent(interaction.data.custom_id);
        if (match === null) return replyNotice("Please use the command again.", "warning");
        const context = yield* createContext(interaction);
        const { guild, user } = context;
        if (match.handler.cooldown && guild !== null) {
          const channels = guild.replayType === "Channels" ? yield* guilds.replayChannels(guild.guildId) : [];
          const waiting = yield* startCooldown(
            replayCooldown({ guild, userId: user.id }, channelIdOf(interaction), channels),
          );
          if (waiting !== null) return waiting;
        }
        count(user.id, componentUsage(interaction.data.custom_id));
        return yield* authorize(match.handler, context, match.argument);
      });

      const runModal = Effect.fn("Interactions.modal")(function* (interaction: APIModalSubmitInteraction) {
        const match = findModal(interaction.data.custom_id);
        if (match === null) return replyNotice("Please use the command again.", "warning");
        return yield* authorize(match.handler, yield* createContext(interaction), match.argument);
      });

      const dispatch = (interaction: APIInteraction): Handled => {
        switch (interaction.type) {
          case InteractionType.Ping:
            return Effect.succeed({ response: { type: InteractionResponseType.Pong } });
          case InteractionType.ApplicationCommand:
            return isChatInput(interaction)
              ? runCommand(interaction)
              : Effect.succeed(replyNotice("This command no longer exists.", "warning"));
          case InteractionType.MessageComponent:
            return runComponent(interaction);
          case InteractionType.ModalSubmit:
            return runModal(interaction);
          default:
            return Effect.succeed({
              response: {
                type: InteractionResponseType.ApplicationCommandAutocompleteResult,
                data: { choices: [] },
              },
            });
        }
      };

      const errorFor = (interaction: APIInteraction) =>
        errorNotice(translator(languageOf(interaction)), interaction.id);

      const annotate = (interaction: APIInteraction) =>
        Effect.annotateLogs({
          interactionId: interaction.id,
          interaction: describe(interaction),
          guildId: interaction.guild_id ?? "none",
        });

      const followThrough = (interaction: APIInteraction, { after, response }: Reply): Effect.Effect<void> =>
        after === undefined
          ? Effect.void
          : after.pipe(
              Effect.asVoid,
              Effect.catchCause((cause) =>
                Effect.logError("An interaction failed after it was answered", cause).pipe(
                  Effect.andThen(
                    (isDeferred(response) ? discord.editReply : discord.followUp)(
                      interaction,
                      errorFor(interaction),
                    ),
                  ),
                  Effect.catch((error) => Effect.logWarning("The error could not be shown", error)),
                  Effect.asVoid,
                ),
              ),
              Effect.provideContext(services),
              annotate(interaction),
            );

      const evaluate = (interaction: APIInteraction): Effect.Effect<Reply> =>
        dispatch(interaction).pipe(
          Effect.timeout(RESPONSE_DEADLINE),
          Effect.catchCause((cause) =>
            Effect.logError("An interaction failed", cause).pipe(Effect.as(reply(errorFor(interaction)))),
          ),
          Effect.provideContext(services),
          annotate(interaction),
        );

      return Interactions.of({
        handle: (interaction) =>
          evaluate(interaction).pipe(
            Effect.tap((result) =>
              Effect.sync(() =>
                inBackground(followThrough(interaction, result).pipe(Effect.delay(FOLLOW_UP_DELAY))),
              ),
            ),
            Effect.map(({ response }) => discord.localize(response)),
          ),
        answer: (interaction) =>
          evaluate(interaction).pipe(
            Effect.flatMap((result) =>
              discord.respond(interaction, result.response).pipe(
                Effect.andThen(followThrough(interaction, result)),
                Effect.catch((error) => Effect.logError("An interaction could not be answered", error)),
              ),
            ),
            annotate(interaction),
          ),
      });
    }),
  );
}
