import {
  ButtonBuilder,
  ButtonStyle,
  type GuildMember,
} from "discord.js";
import type { IGuildModel } from "../../Models/guildModel";
import type WouldYou from "../../wouldYou";
import {
  actionRow,
  collapsible,
  Colors,
  fields,
  overflowMenu,
  panel,
  text,
  type Row,
} from "../../Components";

export function placeholdersCard(
  client: WouldYou,
  guildDb: IGuildModel,
  member: GuildMember,
  rows: Row[] = [],
) {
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
    "{{question}}": client.translation.get(
      guildDb.language,
      "Placeholders.embed.question",
    ),
    "{{new_line}}": "\\n",
  };

  const section = (keys: string[]) =>
    fields(
      keys.map((name) => ({
        name: `\`${name}\``,
        value: `\`${placeholderMap[name]}\``,
      })),
    );

  const t = (key: string) =>
    client.translation.get(guildDb.language, key);

  const children = [
    collapsible([
      {
        label: t("Settings.components.placeholders.user"),
        description: t("Settings.components.placeholders.userDesc"),
        expanded: true,
        children: [
          text(
            section([
              "{{user_displayname}}",
              "{{user_tag}}",
              "{{user_avatarUrl}}",
              "{{@mention}}",
            ]),
          ),
        ],
      },
      {
        label: t("Settings.components.placeholders.server"),
        description: t("Settings.components.placeholders.serverDesc"),
        children: [
          text(
            section([
              "{{guild_name}}",
              "{{guild_member_count}}",
              "{{guild_iconUrl}}",
            ]),
          ),
        ],
      },
      {
        label: t("Settings.components.placeholders.message"),
        description: t("Settings.components.placeholders.messageDesc"),
        children: [text(section(["{{question}}", "{{new_line}}"]))],
      },
    ]),
  ];

  return panel({
    title: client.translation.get(guildDb.language, "Placeholders.embed.title"),
    color: Colors.brand,
    children,
    rows,
  });
}

export async function helpCard(client: WouldYou, guildDb: IGuildModel) {
  const commands = await client.application?.commands.fetch({
    withLocalizations: false,
  });

  const getCommandByName = (name: string) =>
    commands?.find((command) => command.name === name)?.id;

  const description = client.translation.get(
    guildDb?.language,
    "Help.embed.description",
    {
      wouldyourather: getCommandByName("wouldyourather"),
      neverhaveiever: getCommandByName("neverhaveiever"),
      whatwouldyoudo: getCommandByName("whatwouldyoudo"),
      higherlower: getCommandByName("higherlower"),
      truth: getCommandByName("truth"),
      dare: getCommandByName("dare"),
      privacy: getCommandByName("privacy"),
    },
  );

  const t = (key: string) =>
    client.translation.get(guildDb?.language, key);

  const links = overflowMenu([
    {
      label: t("Settings.components.help.links"),
      items: [
        {
          label: t("Settings.components.help.website"),
          url: "https://wouldyoubot.gg",
          emoji: "🌐",
        },
        {
          label: t("Settings.components.help.support"),
          url: "https://discord.gg/vMyXAxEznS",
          emoji: "💬",
        },
        {
          label: t("Settings.components.help.vote"),
          url: "https://top.gg/bot/981649513427111957/vote/",
          emoji: "🗳️",
        },
        {
          label: t("Settings.components.help.premium"),
          url: "https://wouldyoubot.gg/premium",
          emoji: "👑",
        },
      ],
    },
  ]);

  const buttonRow = actionRow(
    new ButtonBuilder()
      .setLabel(client.translation.get(guildDb?.language, "Help.button.invite"))
      .setStyle(ButtonStyle.Link)
      .setEmoji("1009964111045607525")
      .setURL(
        "https://discord.com/oauth2/authorize?client_id=981649513427111957&permissions=275415247936&scope=bot%20applications.commands",
      ),
    new ButtonBuilder()
      .setLabel(
        client.translation.get(guildDb?.language, "Help.button.commands"),
      )
      .setCustomId("viewCommands")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("➡️"),
  );

  return panel({
    title: "Would You - Help",
    description,
    color: Colors.neutral,
    footer: "discord.gg/vMyXAxEznS",
    rows: [buttonRow, actionRow(links)],
  });
}
