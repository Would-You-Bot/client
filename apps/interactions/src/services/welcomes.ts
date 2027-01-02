import { translate } from "@would-you/content";
import { QuestionMessages, Questions } from "@would-you/database";
import type { Guild } from "@would-you/domain";
import type { GuildSummary } from "@would-you/events";
import type { APIUser } from "discord-api-types/v10";
import { Context, Effect, Layer, Random } from "effect";
import type { DiscordError } from "../errors/discord-error.ts";
import { fillPlaceholders, placeholderValues } from "../utils/placeholders.ts";
import { drawQuestion } from "../utils/questions.ts";
import { recordQuestion } from "../utils/record-question.ts";
import { buildWelcomeEmbed } from "../utils/welcome-embed.ts";
import { Discord } from "./discord.ts";

const defaultTemplate = (title: string, ping: boolean) =>
  `${title} ${ping ? "{{@mention}}" : "{{user_tag}}"}! {{question}}`;

const mentionedRoles = (template: string): string[] => [
  ...new Set([...template.matchAll(/<@&(\d+)>/g)].map(([, id = ""]) => id)),
];

export class Welcomes extends Context.Service<
  Welcomes,
  {
    readonly server: (guildId: string) => Effect.Effect<GuildSummary, DiscordError>;
    readonly send: (guild: Guild, server: GuildSummary, user: APIUser) => Effect.Effect<void>;
  }
>()("@would-you/interactions/services/Welcomes") {
  static readonly layer = Layer.effect(
    Welcomes,
    Effect.gen(function* () {
      const { call } = yield* Discord;
      const questions = yield* Questions;
      const questionMessages = yield* QuestionMessages;

      const server = (guildId: string) =>
        call("guild", (api) => api.guilds.get(guildId, { with_counts: true })).pipe(
          Effect.map(
            (guild): GuildSummary => ({
              id: guild.id,
              name: guild.name,
              icon: guild.icon,
              ownerId: guild.owner_id,
              memberCount: guild.approximate_member_count ?? 0,
              features: guild.features,
              vanityUrlCode: guild.vanity_url_code,
            }),
          ),
        );

      const send = Effect.fn("Welcomes.send")(
        function* (guild: Guild, summary: GuildSummary, user: APIUser) {
          const { welcomeChannelId } = guild;
          if (!guild.welcomeEnabled || welcomeChannelId === null || user.bot) return;
          const drawn = yield* drawQuestion({
            type: (yield* Random.nextBoolean) ? "wouldyourather" : "wwyd",
            guild,
            language: guild.language,
            mode: guild.welcomeType,
            avoidRepeats: false,
          }).pipe(Effect.provideService(Questions, questions));
          const values = placeholderValues(
            user,
            summary,
            drawn === null ? "" : (drawn.split ?? drawn.question),
          );
          const embed = guild.welcomeEmbedEnabled ? buildWelcomeEmbed(guild.welcomeEmbed, values) : null;
          const template =
            guild.welcomeMessage ??
            defaultTemplate(translate(guild.language, "Welcome.embed.title"), guild.welcomePing);
          const message = embed === null ? template : (guild.welcomeEmbed.content ?? "");
          const content = fillPlaceholders(message, values).slice(0, 2000);

          yield* call("welcome", (api) =>
            api.channels.createMessage(welcomeChannelId, {
              ...(content === "" ? {} : { content }),
              ...(embed === null ? {} : { embeds: [embed] }),
              allowed_mentions: { parse: [], users: [user.id], roles: mentionedRoles(message) },
            }),
          );
          const shown = embed === null ? message : JSON.stringify(guild.welcomeEmbed);
          if (drawn === null || !shown.includes("{{question}}")) return;
          yield* recordQuestion(drawn, {
            id: crypto.randomUUID(),
            place: "welcome",
            guildId: guild.guildId,
          }).pipe(Effect.provideService(QuestionMessages, questionMessages));
        },
        Effect.catch((error) => Effect.logWarning("A welcome message could not be sent", error)),
        (effect, { guildId }) => Effect.annotateLogs(effect, { guildId }),
      );

      return Welcomes.of({ server, send });
    }),
  );
}
