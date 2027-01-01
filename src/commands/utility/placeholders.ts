import { type GuildMember, SlashCommandBuilder } from "discord.js";
import type { ChatInputCommand } from "../../interfaces";
import { v2 } from "../../util/Components";
import { placeholdersCard } from "../../util/Defaults/Components/UtilityCards";

const command: ChatInputCommand = {
  requireGuild: true,
  cooldown: true,
  data: new SlashCommandBuilder()
    .setName("placeholders")
    .setDescription(
      "Gives you a list of placeholders that you can use in your welcome messages",
    )
    .setContexts([0])
    .setIntegrationTypes([0])
    .setDescriptionLocalizations({
      de: "Gibt dir eine Liste von Platzhaltern, die du in deinen Willkommensnachrichten verwenden kannst",
      "es-ES":
        "Te da una lista de marcadores de posición que puedes usar en tus mensajes de bienvenida",
      fr: "Vous donne une liste de placeholders que vous pouvez utiliser dans vos messages de bienvenue",
      it: "Ti fornisce un elenco di segnaposto che puoi utilizzare nei tuoi messaggi di benvenuto",
    }),

  execute: async (interaction, client, guildDb) => {
    const member = interaction.member as GuildMember;

    await interaction.reply(v2(placeholdersCard(client, guildDb, member), true));
  },
};

export default command;
