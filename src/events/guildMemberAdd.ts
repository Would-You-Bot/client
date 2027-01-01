import { captureException } from "@sentry/node";
import {
  EmbedBuilder,
  type GuildMember,
  type GuildTextBasedChannel,
  PermissionFlagsBits,
} from "discord.js";
import "dotenv/config";
import type { Event } from "../interfaces";
import { Colors, v2 } from "../util/Components";
import { buildErrorCard } from "../util/errorHandler";
import { getQuestionsByType } from "../util/Functions/jsonImport";
import { formatRatherQuestion } from "../util/Functions/ratherFormat";
import type WouldYou from "../util/wouldYou";

function parseColor(value: string | null | undefined) {
  const color = String(value ?? "");
  if (/^#[0-9a-f]{6}$/i.test(color)) {
    return Number.parseInt(color.slice(1), 16);
  }
  return Colors.brand;
}

const event: Event = {
  event: "guildMemberAdd",
  execute: async (client: WouldYou, member: GuildMember) => {
    if (member?.user?.bot) return;
    let guildDb: Awaited<ReturnType<typeof client.database.getGuild>> = null;
    let errorChannel: GuildTextBasedChannel | null = null;
    try {
      guildDb = await client.database.getGuild(member.guild.id, false);
      if (!guildDb || !guildDb?.welcome) return;
      const channel = (await member.guild.channels
        .fetch(guildDb.welcomeChannel)
        .catch((err: Error) => {
          captureException(err);
        })) as GuildTextBasedChannel;

      if (!channel?.id) return;
      errorChannel = channel;

      if (
        member.guild.members.me &&
        !channel
          ?.permissionsFor(member.guild.members.me)
          ?.has([
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.EmbedLinks,
          ])
      )
        return;

      const premium = await client.premium.check(member?.guild.id);

      const randomType =
        Math.random() > 0.5 ? "wouldyourather" : "whatwouldyoudo";

      const language = guildDb?.language != null ? guildDb.language : "en_EN";
      const randomMessage = await getQuestionsByType(
        guildDb.welcomeChannel,
        randomType,
        guildDb,
        language,
        premium.result,
        false,
      );
      const questionText =
        guildDb.wyrSplit && randomType === "wouldyourather"
          ? formatRatherQuestion(
              randomMessage.question,
              language,
              client.translation.get(language, "Rather.embed.uselessname2"),
            ) ?? randomMessage.question
          : randomMessage.question;

      const placeholderMap: Record<string, string> = {
        "{{user_displayname}}": member.user.displayName,
        "{{user_tag}}": member.user.username,
        "{{user_avatarUrl}}":
          member.user.avatarURL() ??
          "https://cdn.discordapp.com/embed/avatars/5.png",
        "{{@mention}}": `<@${member.user.id}>`,
        "{{guild_name}}": member.guild.name,
        "{{guild_member_count}}": member.guild.memberCount.toString(),
        "{{guild_iconUrl}}":
          member.guild.iconURL() ??
          "https://cdn.discordapp.com/embed/avatars/5.png",
        "{{question}}": questionText,
        "{{new_line}}": "\n",
      };

      function Message(message: string) {
        return Object.entries(placeholderMap).reduce(
          (msg, [placeholder, value]) => {
            return msg.replace(new RegExp(placeholder, "g"), value);
          },
          message,
        );
      }

      const messageTemplate =
        guildDb.welcomeMessage ??
        `${client.translation.get(guildDb?.language, "Welcome.embed.title")} ${
          guildDb.welcomePing
            ? `<@${member.user.id}>`
            : `${member.user.username}`
        }! ${randomMessage.question}`;

      function Media(value: unknown) {
        if (!value) return undefined;
        const resolved = Message(String(value));
        return /^https?:\/\//i.test(resolved) ? resolved : undefined;
      }

      const embed = new EmbedBuilder()
        .setColor(parseColor(guildDb.welcomeEmbedColor))
        .setTimestamp(guildDb.welcomeEmbedTimestamp ? Date.now() : null);

      const title = guildDb.welcomeEmbedTitle
        ? Message(guildDb.welcomeEmbedTitle)
        : undefined;
      if (title) embed.setTitle(title);
      const titleURL = Media(guildDb.welcomeEmbedTitleURL);
      if (titleURL) embed.setURL(titleURL);
      if (guildDb.welcomeEmbedDescription) {
        embed.setDescription(Message(guildDb.welcomeEmbedDescription));
      }
      const thumbnail = Media(guildDb.welcomeEmbedThumbnail);
      if (thumbnail) embed.setThumbnail(thumbnail);
      const image = Media(guildDb.welcomeEmbedImage);
      if (image) embed.setImage(image);
      if (guildDb.welcomeEmbedAuthorName) {
        const authorIcon = Media(guildDb.welcomeEmbedAuthorURL);
        embed.setAuthor({
          name: Message(guildDb.welcomeEmbedAuthorName),
          ...(authorIcon ? { iconURL: authorIcon } : {}),
        });
      }
      if (guildDb.welcomeEmbedFooterText) {
        const footerIcon = Media(guildDb.welcomeEmbedFooterURL);
        embed.setFooter({
          text: Message(guildDb.welcomeEmbedFooterText),
          ...(footerIcon ? { iconURL: footerIcon } : {}),
        });
      }

      const content = guildDb.welcomeEmbed
        ? guildDb.welcomeEmbedContent
          ? Message(guildDb.welcomeEmbedContent)
          : undefined
        : Message(messageTemplate);

      channel
        .send({
          content,
          embeds: guildDb.welcomeEmbed ? [embed] : [],
        })
        .catch((err: Error) => {
          captureException(err);
        });
      return;
    } catch (err) {
      captureException(err);
      console.error("[ERROR] guildMemberAdd", err);
      if (errorChannel && guildDb) {
        await errorChannel
          .send({
            ...v2(
              buildErrorCard(client, err, {
                language: guildDb.language,
              }),
            ),
            allowedMentions: { parse: [] },
          })
          .catch((sendError) => captureException(sendError));
      }
    }
  },
};

export default event;
