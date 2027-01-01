import { SlashCommandBuilder } from "discord.js";
import type { ChatInputCommand } from "../../interfaces";
import { v2 } from "../../util/Components";
import { helpCard } from "../../util/Defaults/Components/UtilityCards";

const command: ChatInputCommand = {
  requireGuild: true,
  cooldown: true,
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Shows a list of all the 'Would You' commands")
    .setContexts([0])
    .setIntegrationTypes([0])
    .setDescriptionLocalizations({
      de: "Zeigt eine Liste aller Befehle an",
      "es-ES": "Muestra una lista de cada comando",
      fr: "Affiche une liste de toutes les commandes",
      it: "Mostra un elenco di tutti i comandi",
    }),

  execute: async (interaction, client, guildDb) => {
    const card = await helpCard(client, guildDb);

    await interaction.reply(v2(card));
  },
};

export default command;
