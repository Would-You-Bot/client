import {
  PermissionFlagsBits,
  type PermissionsBitField,
  SlashCommandBuilder,
} from "discord.js";
import type { ChatInputCommand } from "../../interfaces";
import { Colors, panel, v2 } from "../../util/Components";
import { permissionErrorCard } from "../../util/Defaults/Components/SettingsCards";

const descriptions: Record<string, string> = {
  regular: "wyType.embed.descDef",
  mixed: "wyType.embed.descBoth",
  custom: "wyType.embed.descCust",
};

const command: ChatInputCommand = {
  requireGuild: true,
  data: new SlashCommandBuilder()
    .setName("type")
    .setDescription("Changes the kind of questions you get")
    .setContexts([0])
    .setIntegrationTypes([0])
    .setDescriptionLocalizations({
      de: "Ändert den Typ der Nachrichten, die verwendet werden",
      "es-ES": "Cambia el tipo de mensajes que se utilizarán",
      fr: "Modifie le type de messages qui seront utilisés",
      it: "Cambia il tipo di messaggi da utilizzare",
    })
    .addSubcommand((subcommand) =>
      subcommand
        .setName("regular")
        .setDescription("This changes it to use only default messages"),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("mixed")
        .setDescription(
          "This changes it to use both custom & default messages",
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("custom")
        .setDescription("This changes it to use only custom messages"),
    ),

  execute: async (interaction, client, guildDb) => {
    const perms = interaction.member?.permissions as Readonly<PermissionsBitField>;
    const hasManage = perms.has(PermissionFlagsBits.ManageGuild);
    const hasCustom =
      guildDb.customPerm &&
      (interaction?.member?.roles as Readonly<any>).cache.has(
        guildDb.customPerm,
      );

    if (guildDb.customPerm ? !(hasManage || hasCustom) : !hasManage) {
      await interaction.reply(v2(permissionErrorCard(client, guildDb), true));
      return;
    }

    const subcommand = interaction.options.getSubcommand();
    if (!descriptions[subcommand]) return;

    await client.database.updateGuild(
      interaction.guildId || "",
      {
        ...guildDb,
        customTypes: subcommand,
      },
      true,
    );

    const card = panel({
      title: client.translation.get(guildDb?.language, "wyType.embed.title"),
      description: client.translation.get(
        guildDb?.language,
        descriptions[subcommand],
      ),
      color: Colors.brand,
      footer: client.translation.get(guildDb?.language, "Settings.embed.footer"),
    });

    await interaction.reply(v2(card, true));
  },
};

export default command;
