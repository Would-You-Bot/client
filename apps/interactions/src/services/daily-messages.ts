import { TenantId, Webhooks } from "@webhook-sdk/core";
import type { DatabaseError } from "@would-you/database";
import { ChannelWebhooks, DailyRuns, Guilds, QuestionMessages, Questions } from "@would-you/database";
import { type ChannelWebhook, type Guild, isPremium } from "@would-you/domain";
import { DailyMessageDue } from "@would-you/events";
import type { RESTPostAPIWebhookWithTokenJSONBody } from "discord-api-types/v10";
import { Clock, Context, Effect, Layer, Random } from "effect";
import { DailyCard } from "../cards/games/daily-card.ts";
import { AppConfig } from "../config/app-config.ts";
import {
  DAILY_DEADLINE_MINUTES,
  DAILY_SETUP_PROBLEMS,
  DAILY_TENANT,
  DAILY_THREAD_ARCHIVE_MINUTES,
  DEFAULT_WEBHOOK_NAME,
} from "../constants/daily.ts";
import { LOGO_URL } from "../constants/links.ts";
import type { DiscordError } from "../errors/discord-error.ts";
import { cardFormat } from "../utils/card-format.ts";
import { isBrokenWebhook } from "../utils/is-broken-webhook.ts";
import { drawQuestion } from "../utils/questions.ts";
import { recordQuestion } from "../utils/record-question.ts";
import { Discord } from "./discord.ts";
import { WebhookAvatars } from "./webhook-avatars.ts";

type DailyMessage = typeof DailyMessageDue.data.Type;

export class DailyMessages extends Context.Service<
  DailyMessages,
  {
    readonly schedule: Effect.Effect<number>;
    readonly deliver: (message: DailyMessage) => Effect.Effect<void, DatabaseError | DiscordError>;
  }
>()("@would-you/interactions/services/DailyMessages") {
  static readonly layer = Layer.effect(
    DailyMessages,
    Effect.gen(function* () {
      const { applicationId, dailyStartAt } = yield* AppConfig;
      const { call } = yield* Discord;
      const webhooks = yield* Webhooks;
      const avatars = yield* WebhookAvatars;
      const channelWebhooks = yield* ChannelWebhooks;
      const runs = yield* DailyRuns;
      const guilds = yield* Guilds;
      const questions = yield* Questions;
      const questionMessages = yield* QuestionMessages;
      const tenantId = TenantId.make(DAILY_TENANT);

      const schedule = Effect.gen(function* () {
        const due = yield* runs.claimDue(new Date(yield* Clock.currentTimeMillis), dailyStartAt);
        const queued = yield* Effect.forEach(
          due,
          (run) =>
            webhooks
              .send(DailyMessageDue, {
                tenantId,
                idempotencyKey: `${run.guildId}:${run.localDate}`,
                data: {
                  guildId: run.guildId,
                  localDate: run.localDate,
                  scheduledAt: run.scheduledAt.toISOString(),
                },
              })
              .pipe(
                Effect.as([run]),
                Effect.catch((error) =>
                  Effect.logError("A daily message could not be queued", error).pipe(
                    Effect.annotateLogs({ guildId: run.guildId }),
                    Effect.as([]),
                  ),
                ),
              ),
          { concurrency: 20 },
        );
        yield* runs.markQueued(queued.flat());
        return due.length;
      }).pipe(
        Effect.catch((error) =>
          Effect.logError("The daily messages could not be scheduled", error).pipe(Effect.as(0)),
        ),
        Effect.withSpan("DailyMessages.schedule"),
      );

      const loadAvatar = (url: string) =>
        avatars.load(url).pipe(
          Effect.tapError((error) => Effect.logWarning("A webhook avatar could not be loaded", error)),
          Effect.orElseSucceed(() => null),
        );

      const createWebhook = Effect.fn("DailyMessages.createWebhook")(function* (
        guildId: string,
        channelId: string,
        avatarUrl: string,
      ) {
        const avatar = yield* loadAvatar(avatarUrl);
        const created = yield* call("createWebhook", (api) =>
          api.channels.createWebhook(
            channelId,
            { name: DEFAULT_WEBHOOK_NAME, avatar },
            { reason: "Daily messages" },
          ),
        );
        const webhook: ChannelWebhook = {
          channelId,
          guildId,
          webhookId: created.id,
          webhookToken: created.token ?? "",
          avatarUrl: avatar === null ? null : avatarUrl,
        };
        yield* channelWebhooks.save(webhook);
        return webhook;
      });

      const updateAvatar = Effect.fn("DailyMessages.updateAvatar")(function* (
        webhook: ChannelWebhook,
        avatarUrl: string,
      ) {
        if (webhook.avatarUrl === avatarUrl) return webhook;
        const avatar = yield* loadAvatar(avatarUrl);
        if (avatar === null) return webhook;
        return yield* call("webhookAvatar", (api) =>
          api.webhooks.edit(webhook.webhookId, { avatar }, { token: webhook.webhookToken }),
        ).pipe(
          Effect.andThen(channelWebhooks.save({ ...webhook, avatarUrl })),
          Effect.as({ ...webhook, avatarUrl }),
          Effect.catchTag("DiscordError", (error) =>
            isBrokenWebhook(error)
              ? Effect.fail(error)
              : Effect.logWarning("A webhook avatar could not be changed", error).pipe(Effect.as(webhook)),
          ),
        );
      });

      const post = Effect.fn("DailyMessages.post")(function* (
        guildId: string,
        channelId: string,
        avatarUrl: string,
        body: RESTPostAPIWebhookWithTokenJSONBody,
      ) {
        const execute = (webhook: ChannelWebhook) =>
          call("dailyMessage", (api) =>
            api.webhooks.execute(webhook.webhookId, webhook.webhookToken, {
              ...body,
              ...(webhook.avatarUrl === avatarUrl ? {} : { avatar_url: avatarUrl }),
              wait: true,
            }),
          );
        const replace = Effect.flatMap(createWebhook(guildId, channelId, avatarUrl), execute);
        const saved = yield* channelWebhooks.find(channelId);
        if (saved === null) return yield* replace;
        return yield* updateAvatar(saved, avatarUrl).pipe(
          Effect.flatMap(execute),
          Effect.catchIf(
            (error) => error._tag === "DiscordError" && isBrokenWebhook(error),
            () => replace,
          ),
        );
      });

      const openThread = (channelId: string, messageId: string, localDate: string) =>
        call("dailyThread", (api) =>
          api.channels.createThread(
            channelId,
            {
              name: `${localDate.replaceAll("-", "/")} - Daily Message`,
              auto_archive_duration: DAILY_THREAD_ARCHIVE_MINUTES,
            },
            messageId,
          ),
        );

      const replacePin = Effect.fn("DailyMessages.replacePin")(function* (
        channelId: string,
        messageId: string,
      ) {
        const pins = yield* call("pins", (api) => api.channels.getPins(channelId));
        const previous = pins.find((message) => message.application_id === applicationId);
        if (previous !== undefined) {
          yield* call("unpin", (api) => api.channels.unpinMessage(channelId, previous.id));
        }
        yield* call("pin", (api) => api.channels.pinMessage(channelId, messageId));
      });

      const decorate = (
        guild: Guild,
        premium: boolean,
        channelId: string,
        messageId: string,
        localDate: string,
      ) =>
        Effect.all(
          [
            guild.dailyThread ? openThread(channelId, messageId, localDate) : Effect.void,
            guild.dailyAutoPin && premium ? replacePin(channelId, messageId) : Effect.void,
          ].map((step) =>
            Effect.catch(step as Effect.Effect<unknown, DiscordError>, (error) =>
              Effect.logWarning("A daily message was sent without its thread or pin", error),
            ),
          ),
          { discard: true },
        );

      const deliver = Effect.fn("DailyMessages.deliver")(
        function* ({ guildId, localDate, scheduledAt }: DailyMessage) {
          const now = yield* Clock.currentTimeMillis;
          const run = yield* runs.find({ guildId, localDate });
          if (run === null || run.messageId !== null) return;
          if (now - Date.parse(scheduledAt) > DAILY_DEADLINE_MINUTES * 60_000) {
            return yield* Effect.logWarning("A daily message was dropped because it was too late");
          }
          const guild = yield* guilds.find(guildId);
          if (guild === null || !guild.dailyEnabled || guild.dailyChannelId === null) return;
          const types = guild.dailyQuestionTypes;
          const type = types[yield* Random.nextIntBetween(0, types.length - 1)];
          if (type === undefined) return;

          const channelId = guild.dailyChannelId;
          const premium = isPremium(guild, now);
          const question = yield* drawQuestion({
            type,
            guild,
            language: guild.language,
            mode: guild.questionMode,
            avoidRepeats: premium,
          }).pipe(Effect.provideService(Questions, questions));
          if (question === null) return yield* Effect.logWarning("There was no question for a daily message");

          const card = new DailyCard(question, guild.questionMode, guild.dailyRoleId);
          const avatarUrl = (premium ? guild.webhookAvatar : null) ?? LOGO_URL;
          const sent = yield* post(guildId, channelId, avatarUrl, {
            ...card.toMessage({ format: cardFormat(guild) }),
            username: (premium ? guild.webhookName : null) ?? DEFAULT_WEBHOOK_NAME,
          } as RESTPostAPIWebhookWithTokenJSONBody);
          yield* runs.markSent({ guildId, localDate }, sent.id);
          yield* recordQuestion(question, {
            id: crypto.randomUUID(),
            place: "daily",
            guildId,
            channelId,
            messageId: sent.id,
          }).pipe(Effect.provideService(QuestionMessages, questionMessages));
          yield* decorate(guild, premium, channelId, sent.id, localDate);
        },
        (effect, { guildId }) =>
          effect.pipe(
            Effect.catchTag("DiscordError", (error): Effect.Effect<void, DatabaseError | DiscordError> => {
              const problem = DAILY_SETUP_PROBLEMS[Number(error.code)];
              return problem === undefined
                ? Effect.fail(error)
                : Effect.logWarning("Daily messages were turned off for a server", error).pipe(
                    Effect.andThen(guilds.disableDaily(guildId, problem)),
                  );
            }),
            Effect.annotateLogs({ guildId }),
          ),
      );

      return DailyMessages.of({ schedule, deliver });
    }),
  );
}
