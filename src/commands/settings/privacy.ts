import { SlashCommandBuilder } from "discord.js";
import type { ChatInputCommand } from "../../interfaces";
import { v2 } from "../../util/Components";
import { privacyCard } from "../../util/Defaults/Components/SettingsCards";

const command: ChatInputCommand = {
  requireGuild: true,
  data: new SlashCommandBuilder()
    .setName("privacy")
    .setDescription("Changes your privacy settings")
    .setContexts([0, 1, 2])
    .setIntegrationTypes([0, 1])
    .setDescriptionLocalizations({
      de: "Ändert deine Datenschutzeinstellungen",
      "es-ES": "Cambia tu configuración de privacidad",
      fr: "Modifie vos paramètres de confidentialité",
      it: "Modifica le impostazioni sulla privacy",
    }),

  execute: async (interaction, client, guildDb) => {
    const db = await client.database.getUser(interaction.user.id);

    await interaction.reply(
      v2(privacyCard(client, guildDb, Boolean(db?.votePrivacy)), true),
    );
  },
};

export default command;
