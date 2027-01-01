import {
  PermissionFlagsBits,
  type PermissionsBitField,
  SlashCommandBuilder,
} from "discord.js";
import type { ChatInputCommand } from "../../interfaces";
import { Colors, notice, panel, v2 } from "../../util/Components";
import { permissionErrorCard } from "../../util/Defaults/Components/SettingsCards";

const languageMap = {
  de_DE: {
    title: "Sprache geändert!",
    description: "Deutsch wurde als neue Sprache ausgewählt!",
  },
  en_EN: {
    title: "Language changed!",
    description: "English has been selected as the new language!",
  },
  es_ES: {
    title: "¡Idioma cambiado!",
    description: "¡Has seleccionado el español como nuevo idioma!",
  },
  fr_FR: {
    title: "Langue changée!",
    description: "Français a été sélectionné comme nouvelle langue!",
  },
  it_IT: {
    title: "Lingua cambiata!",
    description: "Italiano è stato selezionato come nuova lingua!",
  },
} as Record<string, { title: string; description: string }>;

const command: ChatInputCommand = {
  requireGuild: true,
  data: new SlashCommandBuilder()
    .setName("language")
    .setDescription("Changes the language for your server")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Ändere die Sprache für den aktuellen Server",
      "es-ES": "Cambiar el idioma del bot en el servidor",
      fr: "Changer la langue du serveur actuel",
      it: "Cambia la lingua per il server attuale",
    })
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("What you want to change the language for.")
        .setRequired(true)
        .addChoices(
          { name: "User", value: "user" },
          { name: "Server", value: "server" },
        ),
    )
    .addStringOption((option) =>
      option
        .setName("language")
        .setDescription("The language you want to use.")
        .setRequired(true)
        .addChoices(
          { name: "🇩🇪 Deutsch", value: "de_DE" },
          { name: "🇺🇸 English", value: "en_EN" },
          { name: "🇪🇸 Español", value: "es_ES" },
          { name: "🇫🇷 Français", value: "fr_FR" },
          { name: "🇮🇹 Italiano", value: "it_IT" },
        ),
    ),

  execute: async (interaction, client, guildDb) => {
    const selected = interaction.options.getString("language") || "en_EN";
    const selectedLanguage =
      languageMap[selected] || languageMap.en_EN;

    const card = panel({
      title: selectedLanguage.title,
      description: selectedLanguage.description,
      color: Colors.brand,
      footer: client.translation.get(guildDb?.language, "Settings.embed.footer"),
    });

    switch (interaction.options.getString("type")) {
      case "user": {
        if (interaction.guild) {
          await interaction.reply(
            v2(
              notice(
                "You can only change the language for your user in direct messages!",
                "warning",
              ),
              true,
            ),
          );
          return;
        }
        await client.database.updateUser(
          interaction.user.id,
          { language: selected },
          true,
        );

        await interaction.reply(v2(card, true));
        break;
      }
      case "server": {
        if (!interaction.guild && !interaction.guildId) {
          await interaction.reply(
            v2(
              notice(
                "You can only change the language for the server in a server!",
                "warning",
              ),
              true,
            ),
          );
          return;
        }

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

        await client.database.updateGuild(
          interaction.guildId as string,
          {
            ...guildDb,
            language: selected,
          },
          true,
        );

        await interaction.reply(v2(card, true));
        break;
      }
    }
  },
};

export default command;
