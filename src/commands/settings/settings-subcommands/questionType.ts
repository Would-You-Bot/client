import type { ChatInputCommandInteraction } from "discord.js";
import type { IGuildModel } from "../../../util/Models/guildModel";
import type WouldYou from "../../../util/wouldYou";
import { v2 } from "../../../util/Components";
import { questionSettingsCard } from "../../../util/Defaults/Components/SettingsCards";

export default async function settingsGeneral(
  interaction: ChatInputCommandInteraction,
  client: WouldYou,
  guildDb: IGuildModel,
) {
  await interaction.reply(v2(questionSettingsCard(client, guildDb), true));
}
